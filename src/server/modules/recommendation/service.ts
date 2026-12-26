import type { GoalCategory, Prisma, PrismaClient, WeaknessStatus } from "@/generated/prisma/client";
import { getPrisma } from "@/server/db/client";
import type { TransactionClient } from "@/server/db/transaction";
import { withTransaction } from "@/server/db/transaction";
import { requireLearnerLanguage } from "@/server/modules/content/access";
import { PRACTICEABLE_CARD_TYPES } from "@/server/modules/content/card-types";
import { findOrGenerate } from "@/server/modules/content/service";
import { requirePrimaryTargetLanguage } from "@/server/modules/languages/service";
import { ensureWeaknessDetectionForLanguage } from "@/server/modules/weaknesses/service";
import { RECOMMENDATION_LIMITS, RECOMMENDATION_VERSION, UNRESOLVED_WEAKNESS_STATUSES } from "./config";
import { localDateKey } from "./date";
import {
  chooseRecommendation,
  emptyRankingFactors,
  type RankableCard,
  type RankingContext,
  type RankingDecision,
} from "./rank";

export type RecommendationDeps = {
  prisma?: PrismaClient;
};

type RecommendationDb = PrismaClient | TransactionClient;

const cardInclude = {
  language: { select: { id: true, code: true, name: true } },
  cardSkills: { include: { skill: { select: { id: true, slug: true, name: true } } } },
  cardTopics: { include: { topic: { select: { id: true, slug: true, name: true } } } },
  cardObjectives: { include: { objective: { select: { id: true, slug: true, title: true } } } },
  cardGoals: { include: { goal: { select: { id: true, slug: true, name: true } } } },
} satisfies Prisma.CardInclude;

export async function resolveRecommendationLanguage(
  userId: string,
  languageId: string | undefined,
  prisma: PrismaClient,
) {
  if (languageId) {
    return requireLearnerLanguage(prisma, userId, languageId);
  }
  const primary = await requirePrimaryTargetLanguage(userId);
  return primary.language;
}

export async function getTodayRecommendation(
  userId: string,
  input: { languageId?: string } = {},
  deps: RecommendationDeps = {},
) {
  const prisma = deps.prisma ?? getPrisma();
  const language = await resolveRecommendationLanguage(userId, input.languageId, prisma);
  const stored = await persistActiveRecommendation(userId, language.id, prisma);
  const generationJob = stored.needsGeneration
    ? await requestGenerationIfNeeded(userId, language.id, stored, prisma)
    : null;

  return presentRecommendation(prisma, stored, language, generationJob);
}

export async function persistActiveRecommendation(
  userId: string,
  languageId: string,
  prisma: PrismaClient,
) {
  await ensureWeaknessDetectionForLanguage(userId, languageId, prisma);

  return withTransaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`recommend:${userId}:${languageId}`}))`;

    const profile = await tx.learnerProfile.findUnique({
      where: { userId },
      select: { timezone: true },
    });
    const recommendedOn = localDateKey(new Date(), profile?.timezone ?? "UTC");

    const existing = await tx.learningRecommendation.findFirst({
      where: { userId, languageId, status: "ACTIVE", source: "RANKED" },
      orderBy: { createdAt: "desc" },
    });

    if (existing && (await isReusableRecommendation(tx, userId, existing))) {
      return existing;
    }

    if (existing) {
      await tx.learningRecommendation.update({
        where: { id: existing.id },
        data: { status: "SUPERSEDED" },
      });
    }

    const decision = await computeDecision(tx, userId, languageId);
    return tx.learningRecommendation.create({
      data: toCreateData(userId, languageId, recommendedOn, decision, "RANKED"),
    });
  }, prisma);
}

export async function persistManualRecommendation(
  prisma: RecommendationDb,
  input: {
    userId: string;
    languageId: string;
    cardId: string;
    timezone?: string;
  },
) {
  const card = await prisma.card.findFirst({
    where: { id: input.cardId },
    include: cardInclude,
  });
  const recommendedOn = localDateKey(new Date(), input.timezone ?? "UTC");
  return prisma.learningRecommendation.create({
    data: {
      userId: input.userId,
      languageId: input.languageId,
      cardId: input.cardId,
      skillId: card?.cardSkills[0]?.skill.id ?? null,
      topicId: card?.cardTopics[0]?.topic.id ?? null,
      objectiveId: card?.cardObjectives[0]?.objective.id ?? null,
      status: "ACTIVE",
      source: "MANUAL",
      reasonCode: "MANUAL",
      reason: "You selected this card from Explore.",
      expectedBenefit: "Practice a card you chose yourself.",
      priority: 20,
      needsGeneration: false,
      rankingVersion: RECOMMENDATION_VERSION,
      rankingFactors: emptyRankingFactors() as Prisma.InputJsonValue,
      recommendedOn,
    },
  });
}

export async function consumeRecommendationsForCard(
  prisma: RecommendationDb,
  userId: string,
  languageId: string,
  cardId: string,
) {
  await prisma.learningRecommendation.updateMany({
    where: { userId, languageId, cardId, status: "ACTIVE" },
    data: { status: "CONSUMED", consumedAt: new Date() },
  });
}

export async function computeDecision(
  prisma: RecommendationDb,
  userId: string,
  languageId: string,
): Promise<RankingDecision> {
  const [cards, context] = await Promise.all([
    loadRankableCards(prisma, userId, languageId),
    loadRankingContext(prisma, userId, languageId),
  ]);
  return chooseRecommendation(cards, context);
}

async function isReusableRecommendation(
  prisma: RecommendationDb,
  userId: string,
  existing: {
    languageId: string;
    cardId: string | null;
    needsGeneration: boolean;
    createdAt: Date;
    rankingVersion: string;
  },
) {
  if (existing.rankingVersion !== RECOMMENDATION_VERSION) {
    return false;
  }
  if (existing.needsGeneration) {
    const decision = await computeDecision(prisma, userId, existing.languageId);
    if (decision.card?.id !== existing.cardId || decision.needsGeneration !== existing.needsGeneration) {
      return false;
    }
  }

  if (!existing.cardId) {
    return existing.needsGeneration;
  }

  const card = await prisma.card.findFirst({
    where: { id: existing.cardId, status: "APPROVED" },
    select: { id: true },
  });
  if (!card) {
    return false;
  }

  const completedAfter = await prisma.cardAttempt.findFirst({
    where: {
      userId,
      cardId: existing.cardId,
      kind: "PRACTICE",
      status: "EVALUATED",
      submittedAt: { gte: existing.createdAt },
    },
    select: { id: true },
  });
  return !completedAfter;
}

async function loadRankableCards(
  prisma: RecommendationDb,
  userId: string,
  languageId: string,
): Promise<RankableCard[]> {
  const now = new Date();
  const cards = await prisma.card.findMany({
    where: {
      languageId,
      status: "APPROVED",
      cardType: { in: [...PRACTICEABLE_CARD_TYPES] },
      OR: [{ visibility: "SHARED" }, { visibility: "PRIVATE", ownerUserId: userId }],
    },
    include: {
      ...cardInclude,
      userStates: {
        where: { userId },
        select: { lastReviewedAt: true, exposureCount: true, suspended: true },
      },
      reviewSchedules: {
        where: { userId, status: "ACTIVE" },
        select: { nextReviewAt: true },
      },
    },
    take: RECOMMENDATION_LIMITS.candidateTake,
    orderBy: [{ difficulty: "asc" }, { id: "asc" }],
  });

  return cards.map((card) => {
    const state = card.userStates[0];
    const schedule = card.reviewSchedules[0];
    return {
      id: card.id,
      difficulty: card.difficulty,
      cardType: card.cardType,
      skillIds: card.cardSkills.map((row) => row.skill.id),
      skillNames: Object.fromEntries(card.cardSkills.map((row) => [row.skill.id, row.skill.name])),
      topicIds: card.cardTopics.map((row) => row.topic.id),
      goalIds: card.cardGoals.map((row) => row.goal.id),
      objectiveIds: card.cardObjectives.map((row) => row.objective.id),
      exposureCount: state?.exposureCount ?? 0,
      lastReviewedAt: state?.lastReviewedAt ?? null,
      suspended: state?.suspended ?? false,
      dueReview: Boolean(schedule && schedule.nextReviewAt.getTime() <= now.getTime()),
      dueAt: schedule?.nextReviewAt ?? null,
    };
  });
}

async function loadRankingContext(
  prisma: RecommendationDb,
  userId: string,
  languageId: string,
): Promise<RankingContext> {
  const [skillStates, weaknesses, goals, topics, recentAttempts] = await Promise.all([
    prisma.learnerSkillState.findMany({
      where: { userId, languageId },
      select: { skillId: true, estimatedAbility: true, status: true, trend: true },
    }),
    prisma.weaknessHypothesis.findMany({
      where: {
        userId,
        languageId,
        status: { in: [...UNRESOLVED_WEAKNESS_STATUSES] },
      },
      include: { skill: { select: { name: true } } },
    }),
    prisma.userLearningGoal.findMany({
      where: { userId, languageId },
      include: {
        goal: {
          select: {
            id: true,
            name: true,
            category: true,
            goalSkills: { select: { skillId: true } },
          },
        },
      },
    }),
    prisma.userTopicPreference.findMany({
      where: { userId, languageId },
      select: { topicId: true, priority: true },
    }),
    prisma.cardAttempt.findMany({
      where: { userId, languageId, kind: "PRACTICE", status: "EVALUATED" },
      orderBy: { submittedAt: "desc" },
      take: RECOMMENDATION_LIMITS.recentAttemptWindow,
      include: {
        card: {
          select: {
            cardType: true,
            cardSkills: { select: { skillId: true } },
            cardTopics: { select: { topicId: true } },
          },
        },
      },
    }),
  ]);

  return {
    now: new Date(),
    skillStates: skillStates.map((row) => ({
      skillId: row.skillId,
      estimatedAbility: row.estimatedAbility,
      status: row.status,
      trend: row.trend,
    })),
    weaknesses: weaknesses.map((row) => ({
      skillId: row.skillId,
      skillName: row.skill.name,
      objectiveId: row.objectiveId,
      status: row.status as WeaknessStatus,
      confidence: row.confidence,
    })),
    goals: goals.map((row) => ({
      goalId: row.goal.id,
      name: row.goal.name,
      category: row.goal.category as GoalCategory,
      priority: row.priority,
      skillIds: row.goal.goalSkills.map((link) => link.skillId),
    })),
    topics: topics.map((row) => ({ topicId: row.topicId, priority: row.priority })),
    recentAttempts: recentAttempts.map((row) => ({
      cardId: row.cardId,
      skillIds: row.card.cardSkills.map((link) => link.skillId),
      topicIds: row.card.cardTopics.map((link) => link.topicId),
      cardType: row.card.cardType,
    })),
  };
}

function toCreateData(
  userId: string,
  languageId: string,
  recommendedOn: string,
  decision: RankingDecision,
  source: "RANKED" | "FALLBACK",
): Prisma.LearningRecommendationUncheckedCreateInput {
  return {
    userId,
    languageId,
    cardId: decision.card?.id ?? null,
    skillId: decision.targetSkillId,
    topicId: decision.targetTopicId,
    objectiveId: decision.targetObjectiveId,
    status: "ACTIVE",
    source: decision.card ? source : "FALLBACK",
    reasonCode: decision.reasonCode,
    reason: decision.reason,
    expectedBenefit: decision.expectedBenefit,
    priority: decision.priority,
    needsGeneration: decision.needsGeneration,
    rankingVersion: decision.rankingVersion,
    rankingFactors: (decision.factors ?? emptyRankingFactors()) as Prisma.InputJsonValue,
    generationRequest: decision.needsGeneration
      ? ({
          languageId,
          skillId: decision.targetSkillId,
          topicId: decision.targetTopicId,
          objectiveId: decision.targetObjectiveId,
          goalId: decision.targetGoalId,
          goalIds: decision.targetGoalIds,
          difficulty: decision.targetDifficulty,
          cardType: "MULTIPLE_CHOICE",
          batchSize: 3,
        } as Prisma.InputJsonValue)
      : undefined,
    recommendedOn,
  };
}

async function requestGenerationIfNeeded(
  userId: string,
  languageId: string,
  stored: { generationRequest: Prisma.JsonValue; needsGeneration: boolean },
  prisma: PrismaClient,
) {
  if (!stored.needsGeneration) {
    return null;
  }

  const request = parseGenerationRequest(stored.generationRequest, languageId);
  const pending = await prisma.contentGenerationJob.findFirst({
    where: {
      requestedByUserId: userId,
      languageId,
      status: { in: ["PENDING", "RUNNING"] },
    },
    orderBy: { createdAt: "desc" },
  });
  if (pending) {
    return { id: pending.id, status: pending.status };
  }

  try {
    const result = await findOrGenerate(userId, request);
    return result.job ? { id: result.job.id, status: result.job.status } : null;
  } catch (error) {
    console.warn("[recommendation] generation request failed", error);
    return null;
  }
}

function parseGenerationRequest(value: Prisma.JsonValue, languageId: string) {
  const record = value && typeof value === "object" && !Array.isArray(value) ? value : {};
  const skillId = typeof record.skillId === "string" ? record.skillId : undefined;
  const topicId = typeof record.topicId === "string" ? record.topicId : undefined;
  const objectiveId = typeof record.objectiveId === "string" ? record.objectiveId : undefined;
  const goalId = typeof record.goalId === "string" ? record.goalId : undefined;
  const goalIds = Array.isArray(record.goalIds)
    ? record.goalIds.filter((value): value is string => typeof value === "string")
    : undefined;
  const difficulty = typeof record.difficulty === "number" ? record.difficulty : 4;
  return {
    languageId,
    cardType: "MULTIPLE_CHOICE" as const,
    skillId,
    topicId,
    objectiveId,
    goalId,
    goalIds,
    difficulty: Math.min(10, Math.max(0, Math.round(difficulty))),
    batchSize: 3,
    minCandidates: 1,
  };
}

async function presentRecommendation(
  prisma: PrismaClient,
  stored: {
    id: string;
    cardId: string | null;
    skillId: string | null;
    topicId: string | null;
    objectiveId: string | null;
    reasonCode: string;
    reason: string;
    expectedBenefit: string;
    priority: number;
    needsGeneration: boolean;
    rankingVersion: string;
    source: string;
    recommendedOn: string;
  },
  language: { id: string; name: string; code: string },
  generationJob: { id: string; status: string } | null,
) {
  const [card, skill, topic, objective] = await Promise.all([
    stored.cardId
      ? prisma.card.findFirst({
          where: { id: stored.cardId },
          include: cardInclude,
        })
      : Promise.resolve(null),
    stored.skillId
      ? prisma.skill.findUnique({
          where: { id: stored.skillId },
          select: { id: true, slug: true, name: true },
        })
      : Promise.resolve(null),
    stored.topicId
      ? prisma.topic.findUnique({
          where: { id: stored.topicId },
          select: { id: true, slug: true, name: true },
        })
      : Promise.resolve(null),
    stored.objectiveId
      ? prisma.learningObjective.findUnique({
          where: { id: stored.objectiveId },
          select: { id: true, slug: true, title: true },
        })
      : Promise.resolve(null),
  ]);

  return {
    id: stored.id,
    language: { id: language.id, name: language.name, code: language.code },
    reasonCode: stored.reasonCode,
    reason: stored.reason,
    expectedBenefit: stored.expectedBenefit,
    priority: stored.priority,
    needsGeneration: stored.needsGeneration,
    rankingVersion: stored.rankingVersion,
    source: stored.source,
    recommendedOn: stored.recommendedOn,
    skill,
    topic,
    objective,
    generationJob,
    card: card
      ? {
          id: card.id,
          cardType: card.cardType,
          difficulty: card.difficulty,
          instructions: card.instructions,
          scenario: card.scenario,
          skills: card.cardSkills.map((row) => row.skill),
          topics: card.cardTopics.map((row) => row.topic),
        }
      : null,
  };
}
