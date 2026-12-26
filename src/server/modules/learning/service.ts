import type { GoalCategory, Prisma, PrismaClient } from "@/generated/prisma/client";
import type { TransactionClient } from "@/server/db/transaction";
import { getLLMProvider } from "@/server/ai/providers/registry";
import type { LLMProvider } from "@/server/ai/providers/types";
import { getPrisma } from "@/server/db/client";
import { withTransaction } from "@/server/db/transaction";
import { requireLearnerLanguage } from "@/server/modules/content/access";
import {
  PRACTICEABLE_CARD_TYPES,
  isPracticeableCardType,
  parseLearnerAnswer,
} from "@/server/modules/content/card-types";
import { DomainError } from "@/server/modules/errors";
import { evaluatePracticeAnswer } from "@/server/modules/evaluation/evaluate";
import { listActiveGoalFrameworks } from "@/server/modules/goals/frameworks";
import { requirePrimaryTargetLanguage } from "@/server/modules/languages/service";
import {
  buildAttemptEvidenceContext,
  normalizeErrorPattern,
  observedBehaviorFromEvaluation,
  polarityFromScore,
} from "@/server/modules/skills/evidence";
import { recordEvidenceAndUpdateSkillState } from "@/server/modules/skills/service";
import {
  consumeRecommendationsForCard,
  getTodayRecommendation,
  persistManualRecommendation,
} from "@/server/modules/recommendation/service";
import { detectWeaknessesAfterAttempt } from "@/server/modules/weaknesses/service";
import { enqueueReviewReminders, getReviewSchedule, recordPracticeReview } from "@/server/modules/reviews/service";
import { practiceCardInclude, toPublicPracticeContent } from "./present";
import type { StartPracticeInput, SubmitPracticeAnswerInput } from "./schemas";

export type LearningDeps = {
  prisma?: PrismaClient;
  provider?: LLMProvider;
};

type LearningDb = PrismaClient | TransactionClient;

const HINT_FALLBACK = "Focus on the skill named on this card and answer in the target language.";

export async function startOrResumePractice(userId: string, input: StartPracticeInput, deps: LearningDeps = {}) {
  const prisma = deps.prisma ?? getPrisma();
  const language = await resolvePracticeLanguage(prisma, userId, input.languageId);
  const ranked = input.cardId
    ? null
    : await getTodayRecommendation(userId, { languageId: language.id }, { prisma });

  const opened = await withTransaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`practice:${userId}:${language.id}`}))`;

    const openAttempt = await tx.cardAttempt.findFirst({
      where: {
        userId,
        languageId: language.id,
        kind: "PRACTICE",
        status: { in: ["STARTED", "SUBMITTED"] },
      },
      include: { card: { include: practiceCardInclude }, evaluations: { orderBy: { version: "desc" }, take: 1 } },
      orderBy: { startedAt: "desc" },
    });

    if (openAttempt) {
      return { kind: "open" as const, attempt: openAttempt };
    }

    const card = input.cardId
      ? await requirePracticeCard(tx, userId, language.id, input.cardId)
      : ranked?.card
        ? await requirePracticeCard(tx, userId, language.id, ranked.card.id)
        : null;

    if (!card) {
      return { kind: "empty" as const };
    }

    if (input.cardId) {
      const profile = await tx.learnerProfile.findUnique({
        where: { userId },
        select: { timezone: true },
      });
      await persistManualRecommendation(tx, {
        userId,
        languageId: language.id,
        cardId: card.id,
        timezone: profile?.timezone,
      });
    }

    const attempt = await tx.cardAttempt.create({
      data: {
        userId,
        cardId: card.id,
        languageId: language.id,
        kind: "PRACTICE",
        status: "STARTED",
        cardContentVersion: card.contentVersion,
      },
      include: {
        card: { include: practiceCardInclude },
        evaluations: { orderBy: { version: "desc" }, take: 1 },
      },
    });

    return { kind: "created" as const, attempt };
  }, prisma);

  if (opened.kind === "empty") {
    return {
      empty: true as const,
      language: { id: language.id, name: language.name, code: language.code },
      item: null,
      evaluation: null,
      recommendation: ranked,
      review: null,
    };
  }

  const recommendation = await loadPracticeRecommendation(prisma, userId, language.id, opened.attempt.cardId);

  if (opened.attempt.status === "SUBMITTED" && opened.attempt.evaluations.length === 0) {
    const evaluated = await evaluateSubmittedAttempt(userId, opened.attempt.id, deps);
    return { ...evaluated, recommendation };
  }

  return {
    empty: false as const,
    item: toPublicItem(opened.attempt),
    evaluation: null,
    recommendation,
    review: null,
  };
}

export async function requestPracticeHint(userId: string, attemptId: string, deps: LearningDeps = {}) {
  const prisma = deps.prisma ?? getPrisma();
  const attempt = await requireOwnedPracticeAttempt(prisma, userId, attemptId);
  if (attempt.status !== "STARTED") {
    throw new DomainError("CONFLICT", "Hints are available only before you submit.");
  }

  await prisma.cardAttempt.update({
    where: { id: attempt.id },
    data: { hintUsed: true, assistanceLevel: Math.max(attempt.assistanceLevel, 1) },
  });

  return {
    attemptId: attempt.id,
    hint: attempt.card.explanation?.trim() || HINT_FALLBACK,
    hintUsed: true,
  };
}

export async function submitPracticeAnswer(
  userId: string,
  input: SubmitPracticeAnswerInput,
  deps: LearningDeps = {},
) {
  const prisma = deps.prisma ?? getPrisma();
  const attempt = await requireOwnedPracticeAttempt(prisma, userId, input.attemptId);

  if (attempt.status === "EVALUATED") {
    throw new DomainError("CONFLICT", "This card was already submitted.");
  }
  if (attempt.status === "ABANDONED") {
    throw new DomainError("CONFLICT", "This attempt is no longer active.");
  }

  if (attempt.status === "STARTED") {
    try {
      parseLearnerAnswer(attempt.card.cardType, input.answer);
    } catch {
      throw new DomainError("VALIDATION", "The answer does not match this card type.");
    }

    await prisma.cardAttempt.update({
      where: { id: attempt.id },
      data: {
        status: "SUBMITTED",
        rawAnswer: input.answer as Prisma.InputJsonValue,
        submittedAt: new Date(),
      },
    });
  }

  return evaluateSubmittedAttempt(userId, attempt.id, deps);
}

async function evaluateSubmittedAttempt(userId: string, attemptId: string, deps: LearningDeps) {
  const prisma = deps.prisma ?? getPrisma();
  const provider = deps.provider ?? getLLMProvider();
  const attempt = await requireOwnedPracticeAttempt(prisma, userId, attemptId);

  if (attempt.status === "EVALUATED" && attempt.evaluations[0]) {
    return {
      ...toSubmitResult(attempt, attempt.evaluations[0]),
      review: await getReviewSchedule(userId, attempt.cardId, prisma),
    };
  }
  if (attempt.status !== "SUBMITTED" || attempt.rawAnswer == null) {
    throw new DomainError("CONFLICT", "Submit an answer before evaluation.");
  }

  const goals = await prisma.userLearningGoal.findMany({
    where: { userId, languageId: attempt.languageId },
    include: { goal: { select: { category: true } } },
  });
  const frameworks = await listActiveGoalFrameworks(userId, attempt.languageId, prisma);

  const evaluation = await evaluatePracticeAnswer({
    prisma,
    provider,
    userId,
    cardType: attempt.card.cardType,
    languageName: attempt.card.language.name,
    instructions: attempt.card.instructions,
    scenario: attempt.card.scenario,
    content: attempt.card.content,
    expectedAnswer: attempt.card.expectedAnswer,
    cardRubric: attempt.card.rubric,
    answer: attempt.rawAnswer,
    skillSlugs: attempt.card.cardSkills.map((row) => row.skill.slug),
    objectives: attempt.card.cardObjectives.map((row) => row.objective),
    goalCategories: goals.map((row) => row.goal.category) as GoalCategory[],
    frameworks,
  });

  const submittedAt = attempt.submittedAt ?? new Date();

  const persisted = await withTransaction(async (tx) => {
    const current = await tx.cardAttempt.findFirst({
      where: { id: attempt.id, userId },
      include: { evaluations: true },
    });
    if (!current) {
      throw new DomainError("NOT_FOUND", "Practice attempt not found.");
    }
    if (current.status === "EVALUATED" && current.evaluations[0]) {
      return { evaluation: current.evaluations[0], review: null };
    }

    const created = await tx.evaluation.create({
      data: {
        attemptId: attempt.id,
        version: 1,
        overallScore: evaluation.overallScore,
        dimensionScores: evaluation.dimensionScores,
        dimensionConfidence: evaluation.dimensionConfidence,
        supportingEvidence: evaluation.supportingEvidence,
        detectedErrors: evaluation.detectedErrors,
        suggestedCorrections: evaluation.suggestedCorrections,
        positiveObservations: evaluation.positiveObservations,
        learnerFeedback: evaluation.learnerFeedback,
        suggestedNextObjectiveId: evaluation.suggestedNextObjectiveId,
        evaluatorKind: evaluation.evaluatorKind,
        provider: evaluation.provider,
        model: evaluation.model,
        promptVersion: evaluation.promptVersion,
        rubricVersion: evaluation.rubricVersion,
        evaluationLogicVersion: evaluation.evaluationLogicVersion,
        unofficialExamScore: evaluation.unofficialExamScore,
        goalFrameworkConfigId: evaluation.frameworkConfigId,
        appliedGoalIds: evaluation.appliedGoalIds,
      },
    });

    await tx.cardAttempt.update({
      where: { id: attempt.id },
      data: {
        status: "EVALUATED",
        attemptScore: evaluation.overallScore,
      },
    });

    const evidenceContext = buildAttemptEvidenceContext({
      kind: "PRACTICE",
      cardId: attempt.cardId,
      cardType: attempt.card.cardType,
      hintUsed: attempt.hintUsed,
      assistanceLevel: attempt.assistanceLevel,
      difficulty: attempt.card.difficulty,
      score: evaluation.overallScore,
      detectedErrors: evaluation.detectedErrors,
      errorPatterns: evaluation.detectedErrors.map(normalizeErrorPattern),
      topicIds: attempt.card.cardTopics.map((row) => row.topic.id),
      topicSlugs: attempt.card.cardTopics.map((row) => row.topic.slug),
    });

    for (const cardSkill of attempt.card.cardSkills) {
      await recordEvidenceAndUpdateSkillState(tx, {
        userId,
        languageId: attempt.languageId,
        skillId: cardSkill.skill.id,
        objectiveId: attempt.card.cardObjectives[0]?.objective.id ?? null,
        attemptId: attempt.id,
        evaluationId: created.id,
        evidenceType: "PRACTICE_ATTEMPT",
        observedBehavior: observedBehaviorFromEvaluation({
          detectedErrors: evaluation.detectedErrors,
          positiveObservations: evaluation.positiveObservations,
          learnerFeedback: evaluation.learnerFeedback,
        }),
        polarity: polarityFromScore(evaluation.overallScore),
        modality: evaluation.modality,
        severity: Number(Math.abs(evaluation.overallScore - 0.5).toFixed(3)),
        evaluatorConfidence: evaluation.evaluatorConfidence,
        hintUsed: attempt.hintUsed,
        assistanceLevel: attempt.assistanceLevel,
        difficulty: attempt.card.difficulty,
        score: evaluation.overallScore,
        context: evidenceContext,
        evaluationVersion: evaluation.evaluationLogicVersion,
        assessedAt: submittedAt,
        isDiagnostic: false,
        reason: "Practice evidence updated the skill estimate.",
      });
    }

    await detectWeaknessesAfterAttempt(tx, {
      userId,
      languageId: attempt.languageId,
      skillIds: attempt.card.cardSkills.map((row) => row.skill.id),
      now: submittedAt,
    });

    const review = await recordPracticeReview(tx, {
      userId,
      cardId: attempt.cardId,
      score: evaluation.overallScore,
      hintUsed: attempt.hintUsed,
      assistanceLevel: attempt.assistanceLevel,
      reviewedAt: submittedAt,
    });

    await consumeRecommendationsForCard(tx, userId, attempt.languageId, attempt.cardId);

    return { evaluation: created, review };
  }, prisma);

  if (persisted.review) {
    await enqueueReviewReminders(userId, attempt.cardId, prisma);
  }

  return {
    empty: false as const,
    item: toPublicItem({ ...attempt, status: "EVALUATED", hintUsed: attempt.hintUsed }),
    evaluation: toPublicEvaluation(persisted.evaluation, attempt.card.explanation),
    review: persisted.review,
  };
}

async function resolvePracticeLanguage(prisma: PrismaClient, userId: string, languageId?: string) {
  if (languageId) {
    return requireLearnerLanguage(prisma, userId, languageId);
  }
  const primary = await requirePrimaryTargetLanguage(userId);
  return primary.language;
}

async function requirePracticeCard(
  prisma: LearningDb,
  userId: string,
  languageId: string,
  cardId: string,
) {
  const card = await prisma.card.findFirst({
    where: {
      id: cardId,
      languageId,
      status: "APPROVED",
      cardType: { in: [...PRACTICEABLE_CARD_TYPES] },
      OR: [{ visibility: "SHARED" }, { visibility: "PRIVATE", ownerUserId: userId }],
    },
    include: practiceCardInclude,
  });
  if (!card || !isPracticeableCardType(card.cardType)) {
    throw new DomainError("NOT_FOUND", "That card is not available for practice.");
  }
  return card;
}

async function loadPracticeRecommendation(
  prisma: PrismaClient,
  userId: string,
  languageId: string,
  cardId: string,
) {
  const stored = await prisma.learningRecommendation.findFirst({
    where: { userId, languageId, cardId, status: "ACTIVE" },
    orderBy: { createdAt: "desc" },
  });
  if (!stored) {
    return null;
  }
  return {
    id: stored.id,
    reasonCode: stored.reasonCode,
    reason: stored.reason,
    expectedBenefit: stored.expectedBenefit,
    source: stored.source,
    needsGeneration: stored.needsGeneration,
    rankingVersion: stored.rankingVersion,
  };
}

async function requireOwnedPracticeAttempt(prisma: PrismaClient, userId: string, attemptId: string) {
  const attempt = await prisma.cardAttempt.findFirst({
    where: { id: attemptId, userId, kind: "PRACTICE" },
    include: {
      card: { include: practiceCardInclude },
      evaluations: { orderBy: { version: "desc" }, take: 1 },
    },
  });
  if (!attempt) {
    throw new DomainError("NOT_FOUND", "Practice attempt not found.");
  }
  if (!isPracticeableCardType(attempt.card.cardType)) {
    throw new DomainError("VALIDATION", "That card type cannot be practiced yet.");
  }
  return attempt;
}

function toPublicItem(attempt: {
  id: string;
  hintUsed: boolean;
  status: string;
  card: Prisma.CardGetPayload<{ include: typeof practiceCardInclude }>;
}) {
  return {
    attemptId: attempt.id,
    status: attempt.status,
    hintUsed: attempt.hintUsed,
    card: {
      id: attempt.card.id,
      cardType: attempt.card.cardType,
      difficulty: attempt.card.difficulty,
      scenario: attempt.card.scenario,
      context: attempt.card.context,
      register: attempt.card.register,
      instructions: attempt.card.instructions,
      language: attempt.card.language,
      skills: attempt.card.cardSkills.map((row) => row.skill),
      topics: attempt.card.cardTopics.map((row) => row.topic),
      objectives: attempt.card.cardObjectives.map((row) => row.objective),
      content: toPublicPracticeContent(
        attempt.card.cardType,
        attempt.card.content,
        attempt.card.expectedAnswer,
      ),
    },
  };
}

function toPublicEvaluation(
  saved: {
    id: string;
    overallScore: number;
    dimensionScores: Prisma.JsonValue;
    dimensionConfidence: Prisma.JsonValue;
    detectedErrors: Prisma.JsonValue;
    suggestedCorrections: Prisma.JsonValue;
    positiveObservations: Prisma.JsonValue;
    learnerFeedback: string;
    unofficialExamScore: boolean;
    evaluatorKind: string;
    rubricVersion: string;
    appliedGoalIds?: Prisma.JsonValue;
    supportingEvidence?: Prisma.JsonValue;
  },
  explanation: string | null,
) {
  return {
    id: saved.id,
    overallScore: saved.overallScore,
    dimensionScores: saved.dimensionScores,
    dimensionConfidence: saved.dimensionConfidence,
    detectedErrors: saved.detectedErrors,
    suggestedCorrections: saved.suggestedCorrections,
    positiveObservations: saved.positiveObservations,
    learnerFeedback: saved.learnerFeedback,
    unofficialExamScore: saved.unofficialExamScore,
    unofficialDisclaimer: saved.unofficialExamScore
      ? "Any exam-related score here is unofficial practice feedback, not an official exam result."
      : null,
    evaluatorKind: saved.evaluatorKind,
    rubricVersion: saved.rubricVersion,
    appliedGoalIds: asJsonStringList(saved.appliedGoalIds ?? []),
    cardExplanation: explanation,
    supportingEvidence: saved.supportingEvidence ?? [],
  };
}

export async function getEvaluatedPracticeContext(
  userId: string,
  attemptId: string,
  deps: LearningDeps = {},
) {
  const prisma = deps.prisma ?? getPrisma();
  const attempt = await requireOwnedPracticeAttempt(prisma, userId, attemptId);
  const evaluation = attempt.evaluations[0];
  if (attempt.status !== "EVALUATED" || !evaluation) {
    throw new DomainError("CONFLICT", "Evaluate the card before requesting an explanation.");
  }

  return {
    attemptId: attempt.id,
    userId: attempt.userId,
    languageId: attempt.languageId,
    hintUsed: attempt.hintUsed,
    rawAnswer: attempt.rawAnswer,
    card: {
      id: attempt.card.id,
      cardType: attempt.card.cardType,
      difficulty: attempt.card.difficulty,
      scenario: attempt.card.scenario,
      context: attempt.card.context,
      instructions: attempt.card.instructions,
      language: attempt.card.language,
      skills: attempt.card.cardSkills.map((row) => row.skill),
      topics: attempt.card.cardTopics.map((row) => row.topic),
      objectives: attempt.card.cardObjectives.map((row) => row.objective),
      content: toPublicPracticeContent(attempt.card.cardType, attempt.card.content, attempt.card.expectedAnswer),
    },
    evaluation: {
      id: evaluation.id,
      overallScore: evaluation.overallScore,
      detectedErrors: asJsonStringList(evaluation.detectedErrors),
      suggestedCorrections: asJsonStringList(evaluation.suggestedCorrections),
      positiveObservations: asJsonStringList(evaluation.positiveObservations),
      learnerFeedback: evaluation.learnerFeedback,
      suggestedNextObjectiveId: evaluation.suggestedNextObjectiveId,
      promptVersion: evaluation.promptVersion,
      rubricVersion: evaluation.rubricVersion,
    },
  };
}

function asJsonStringList(value: Prisma.JsonValue): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function toSubmitResult(
  attempt: {
    id: string;
    hintUsed: boolean;
    status: string;
    card: Prisma.CardGetPayload<{ include: typeof practiceCardInclude }>;
  },
  saved: {
    id: string;
    overallScore: number;
    dimensionScores: Prisma.JsonValue;
    dimensionConfidence: Prisma.JsonValue;
    detectedErrors: Prisma.JsonValue;
    suggestedCorrections: Prisma.JsonValue;
    positiveObservations: Prisma.JsonValue;
    learnerFeedback: string;
    unofficialExamScore: boolean;
    evaluatorKind: string;
    rubricVersion: string;
    appliedGoalIds?: Prisma.JsonValue;
    supportingEvidence?: Prisma.JsonValue;
  },
) {
  return {
    empty: false as const,
    item: toPublicItem(attempt),
    evaluation: toPublicEvaluation(saved, attempt.card.explanation),
    recommendation: null,
    review: null,
  };
}
