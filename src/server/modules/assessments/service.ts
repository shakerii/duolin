import type { Prisma } from "@/generated/prisma/client";
import { getPrisma } from "@/server/db/client";
import { withTransaction } from "@/server/db/transaction";
import { DIAGNOSTIC_CARD_TAG } from "@/server/modules/assessments/diagnostic-item";
import { DomainError } from "@/server/modules/errors";
import { requirePrimaryTargetLanguage } from "@/server/modules/languages/service";
import {
  buildAttemptEvidenceContext,
  normalizeErrorPattern,
  observedBehaviorFromEvaluation,
  polarityFromScore,
} from "@/server/modules/skills/evidence";
import {
  ensureUnassessedSkillStates,
  recordEvidenceAndUpdateSkillState,
} from "@/server/modules/skills/service";
import { detectWeaknessesAfterAttempt } from "@/server/modules/weaknesses/service";
import {
  ONBOARDING_COMPLETE_STEP,
} from "@/server/modules/users/onboarding";
import {
  DIAGNOSTIC_EVALUATION_VERSION,
  DIAGNOSTIC_RUBRIC_VERSION,
  evaluateDiagnosticAnswer,
  parseDiagnosticItem,
} from "./evaluate-diagnostic";
import {
  DIAGNOSTIC_ITEM_LIMIT,
  DIAGNOSTIC_TOP_LEVEL_SKILLS,
  type DiagnosticAnswer,
  type DiagnosticTopLevelSkill,
} from "./diagnostic-item";
import { parseDiagnosticPlan, type DiagnosticPlanItem } from "./plan";
import {
  emptySkillCounts,
  selectNextDiagnosticItem,
  type DiagnosticCandidate,
} from "./select-item";
import type { SubmitDiagnosticAnswerInput } from "./schemas";

type PublicDiagnosticItem = {
  sessionId: string;
  attemptId: string;
  index: number;
  total: number;
  cardType: string;
  difficulty: number;
  scenario: string | null;
  context: string | null;
  instructions: string;
  topLevelSkill: DiagnosticTopLevelSkill;
  content: {
    prompt: string;
    passage?: string;
    transcript?: string;
    options?: { id: string; text: string }[];
    minWords?: number;
  };
};

export async function getDiagnosticStatus(userId: string, languageId?: string) {
  const language = languageId
    ? await requireOwnedTargetLanguage(userId, languageId)
    : await requirePrimaryTargetLanguage(userId);

  const session = await getPrisma().diagnosticSession.findFirst({
    where: { userId, languageId: language.languageId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      status: true,
      currentIndex: true,
      itemLimit: true,
      startedAt: true,
      completedAt: true,
    },
  });

  return {
    languageId: language.languageId,
    languageName: language.language.name,
    session,
  };
}

export async function startOrResumeDiagnostic(userId: string, languageId?: string) {
  const language = languageId
    ? await requireOwnedTargetLanguage(userId, languageId)
    : await requirePrimaryTargetLanguage(userId);

  const existingCompleted = await getPrisma().diagnosticSession.findFirst({
    where: { userId, languageId: language.languageId, status: "COMPLETED" },
    orderBy: { completedAt: "desc" },
  });

  const inProgress = await getPrisma().diagnosticSession.findFirst({
    where: { userId, languageId: language.languageId, status: "IN_PROGRESS" },
    orderBy: { startedAt: "desc" },
  });

  if (!inProgress && existingCompleted) {
    return {
      completed: true as const,
      sessionId: existingCompleted.id,
      item: null,
    };
  }

  const session =
    inProgress ??
    (await getPrisma().diagnosticSession.create({
      data: {
        userId,
        languageId: language.languageId,
        itemLimit: DIAGNOSTIC_ITEM_LIMIT,
        plan: [],
      },
    }));

  if (session.currentIndex >= session.itemLimit) {
    await completeDiagnosticSession(userId, session.id);
    return {
      completed: true as const,
      sessionId: session.id,
      item: null,
    };
  }

  const item = await ensureCurrentDiagnosticItem(userId, session.id);
  return {
    completed: false as const,
    sessionId: session.id,
    item,
  };
}

export async function submitDiagnosticAnswer(userId: string, input: SubmitDiagnosticAnswerInput) {
  const session = await getPrisma().diagnosticSession.findFirst({
    where: { id: input.sessionId, userId },
  });
  if (!session) {
    throw new DomainError("NOT_FOUND", "Diagnostic session not found.");
  }
  if (session.status !== "IN_PROGRESS") {
    throw new DomainError("CONFLICT", "This diagnostic session is already finished.");
  }

  const attempt = await getPrisma().cardAttempt.findFirst({
    where: {
      id: input.attemptId,
      userId,
      diagnosticSessionId: session.id,
      kind: "DIAGNOSTIC",
    },
    include: {
      card: {
        include: {
          cardSkills: { include: { skill: { select: { id: true, slug: true } } } },
          cardTopics: { include: { topic: { select: { id: true, slug: true } } } },
          cardObjectives: { include: { objective: { select: { id: true } } } },
        },
      },
    },
  });
  if (!attempt) {
    throw new DomainError("NOT_FOUND", "Diagnostic item not found.");
  }
  if (attempt.status !== "STARTED") {
    throw new DomainError("CONFLICT", "This diagnostic item was already submitted.");
  }

  const parsed = parseDiagnosticItem(attempt.card.content, attempt.card.expectedAnswer);
  const evaluation = evaluateDiagnosticAnswer({
    cardType: attempt.card.cardType,
    content: parsed.content,
    expected: parsed.expected,
    answer: input.answer,
  });

  const submittedAt = new Date();

  await withTransaction(async (tx) => {
    await tx.cardAttempt.update({
      where: { id: attempt.id },
      data: {
        status: "EVALUATED",
        rawAnswer: input.answer as Prisma.InputJsonValue,
        attemptScore: evaluation.overallScore,
        submittedAt,
      },
    });

    const savedEvaluation = await tx.evaluation.create({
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
        evaluatorKind: "DETERMINISTIC",
        rubricVersion: DIAGNOSTIC_RUBRIC_VERSION,
        evaluationLogicVersion: DIAGNOSTIC_EVALUATION_VERSION,
      },
    });

    const evidenceContext = buildAttemptEvidenceContext({
      kind: "DIAGNOSTIC",
      diagnosticSessionId: session.id,
      cardId: attempt.cardId,
      cardType: attempt.card.cardType,
      hintUsed: false,
      assistanceLevel: 0,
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
        languageId: session.languageId,
        skillId: cardSkill.skill.id,
        objectiveId: attempt.card.cardObjectives[0]?.objective.id ?? null,
        attemptId: attempt.id,
        evaluationId: savedEvaluation.id,
        evidenceType: "DIAGNOSTIC_ATTEMPT",
        observedBehavior: observedBehaviorFromEvaluation({
          detectedErrors: evaluation.detectedErrors,
          positiveObservations: evaluation.positiveObservations,
          learnerFeedback: evaluation.learnerFeedback,
        }),
        polarity: polarityFromScore(evaluation.overallScore),
        modality: evaluation.modality,
        severity: Number(Math.abs(evaluation.overallScore - 0.5).toFixed(3)),
        evaluatorConfidence: evaluation.evaluatorConfidence,
        hintUsed: false,
        assistanceLevel: 0,
        difficulty: attempt.card.difficulty,
        score: evaluation.overallScore,
        context: evidenceContext,
        evaluationVersion: DIAGNOSTIC_EVALUATION_VERSION,
        assessedAt: submittedAt,
        isDiagnostic: true,
        reason: "Diagnostic evidence updated the skill estimate.",
      });
    }

    await detectWeaknessesAfterAttempt(tx, {
      userId,
      languageId: session.languageId,
      skillIds: attempt.card.cardSkills.map((row) => row.skill.id),
      now: submittedAt,
    });

    const nextIndex = session.currentIndex + 1;
    await tx.diagnosticSession.update({
      where: { id: session.id },
      data: { currentIndex: nextIndex },
    });
  });

  const refreshed = await getPrisma().diagnosticSession.findUniqueOrThrow({
    where: { id: session.id },
  });

  if (refreshed.currentIndex >= refreshed.itemLimit) {
    await completeDiagnosticSession(userId, refreshed.id);
    return {
      completed: true as const,
      sessionId: refreshed.id,
      feedback: evaluation.learnerFeedback,
      item: null,
    };
  }

  const item = await ensureCurrentDiagnosticItem(userId, refreshed.id);
  return {
    completed: false as const,
    sessionId: refreshed.id,
    feedback: evaluation.learnerFeedback,
    item,
  };
}

async function completeDiagnosticSession(userId: string, sessionId: string) {
  await withTransaction(async (tx) => {
    const session = await tx.diagnosticSession.findFirst({
      where: { id: sessionId, userId },
    });
    if (!session) {
      throw new DomainError("NOT_FOUND", "Diagnostic session not found.");
    }

    await ensureUnassessedSkillStates(tx, {
      userId,
      languageId: session.languageId,
    });

    await tx.diagnosticSession.update({
      where: { id: session.id },
      data: {
        status: "COMPLETED",
        completedAt: new Date(),
      },
    });

    const profile = await tx.learnerProfile.findUnique({
      where: { userId },
      select: { onboardingCompletedAt: true },
    });
    if (profile && !profile.onboardingCompletedAt) {
      await tx.learnerProfile.update({
        where: { userId },
        data: {
          onboardingStep: ONBOARDING_COMPLETE_STEP,
          onboardingCompletedAt: new Date(),
        },
      });
    }
  });
}

async function ensureCurrentDiagnosticItem(userId: string, sessionId: string): Promise<PublicDiagnosticItem> {
  const session = await getPrisma().diagnosticSession.findFirst({
    where: { id: sessionId, userId },
  });
  if (!session) {
    throw new DomainError("NOT_FOUND", "Diagnostic session not found.");
  }

  const started = await getPrisma().cardAttempt.findFirst({
    where: {
      diagnosticSessionId: session.id,
      userId,
      kind: "DIAGNOSTIC",
      status: "STARTED",
    },
    include: { card: true },
    orderBy: { startedAt: "desc" },
  });

  if (started) {
    return toPublicItem(session.id, started.id, session.currentIndex, session.itemLimit, started.card);
  }

  const plan = parseDiagnosticPlan(session.plan);
  if (session.currentIndex < plan.length) {
    const planned = plan[session.currentIndex];
    if (!planned) {
      throw new DomainError("CONFLICT", "Diagnostic plan is incomplete.");
    }
    return createAttemptForCard(userId, session.id, planned, session.currentIndex, session.itemLimit);
  }

  const next = await chooseNextPlanItem(userId, session.languageId, plan, session.id);
  if (!next) {
    throw new DomainError("NOT_FOUND", "No diagnostic items are available for this language.");
  }

  const nextPlan = [...plan, next];
  await getPrisma().diagnosticSession.update({
    where: { id: session.id },
    data: { plan: nextPlan as Prisma.InputJsonValue },
  });

  return createAttemptForCard(userId, session.id, next, session.currentIndex, session.itemLimit);
}

async function chooseNextPlanItem(
  userId: string,
  languageId: string,
  plan: DiagnosticPlanItem[],
  sessionId: string,
): Promise<DiagnosticPlanItem | null> {
  const candidates = await loadDiagnosticCandidates(languageId);
  const evaluated = await getPrisma().cardAttempt.findMany({
    where: {
      userId,
      diagnosticSessionId: sessionId,
      kind: "DIAGNOSTIC",
      status: "EVALUATED",
    },
    select: { cardId: true, attemptScore: true, card: { select: { tags: true, cardTopics: { include: { topic: true } } } } },
  });

  const skillCounts = emptySkillCounts();
  const lastScoreBySkill: Partial<Record<DiagnosticTopLevelSkill, number>> = {};
  const usedTopics: string[] = [];

  for (const item of plan) {
    skillCounts[item.topLevelSkill] += 1;
  }

  for (const attempt of evaluated) {
    const skill = DIAGNOSTIC_TOP_LEVEL_SKILLS.find((slug) => attempt.card.tags.includes(slug));
    if (skill && attempt.attemptScore !== null) {
      lastScoreBySkill[skill] = attempt.attemptScore;
    }
    for (const cardTopic of attempt.card.cardTopics) {
      usedTopics.push(cardTopic.topic.slug);
    }
  }

  const selected = selectNextDiagnosticItem(candidates, {
    usedCardIds: plan.map((item) => item.cardId),
    skillCounts,
    lastScoreBySkill,
    usedTopics,
  });

  return selected
    ? {
        cardId: selected.cardId,
        topLevelSkill: selected.topLevelSkill,
        difficulty: selected.difficulty,
      }
    : null;
}

async function loadDiagnosticCandidates(languageId: string): Promise<DiagnosticCandidate[]> {
  const cards = await getPrisma().card.findMany({
    where: {
      languageId,
      status: "APPROVED",
      visibility: "SHARED",
      tags: { has: DIAGNOSTIC_CARD_TAG },
    },
    include: {
      cardTopics: { include: { topic: { select: { slug: true } } } },
    },
  });

  return cards.flatMap((card) => {
    const topLevelSkill = DIAGNOSTIC_TOP_LEVEL_SKILLS.find((skill) => card.tags.includes(skill));
    if (!topLevelSkill) {
      return [];
    }
    return [
      {
        cardId: card.id,
        topLevelSkill,
        difficulty: card.difficulty,
        topicSlug: card.cardTopics[0]?.topic.slug ?? null,
      },
    ];
  });
}

async function createAttemptForCard(
  userId: string,
  sessionId: string,
  planItem: DiagnosticPlanItem,
  index: number,
  total: number,
): Promise<PublicDiagnosticItem> {
  const session = await getPrisma().diagnosticSession.findUniqueOrThrow({ where: { id: sessionId } });
  const card = await getPrisma().card.findUniqueOrThrow({ where: { id: planItem.cardId } });

  const attempt = await getPrisma().cardAttempt.create({
    data: {
      userId,
      cardId: card.id,
      languageId: session.languageId,
      diagnosticSessionId: session.id,
      kind: "DIAGNOSTIC",
      status: "STARTED",
      cardContentVersion: card.contentVersion,
    },
  });

  return toPublicItem(sessionId, attempt.id, index, total, card);
}

function toPublicItem(
  sessionId: string,
  attemptId: string,
  index: number,
  total: number,
  card: {
    cardType: string;
    difficulty: number;
    scenario: string | null;
    context: string | null;
    instructions: string;
    tags: string[];
    content: Prisma.JsonValue;
    expectedAnswer: Prisma.JsonValue;
  },
): PublicDiagnosticItem {
  const parsed = parseDiagnosticItem(card.content, card.expectedAnswer);
  const topLevelSkill =
    DIAGNOSTIC_TOP_LEVEL_SKILLS.find((skill) => card.tags.includes(skill)) ?? "reading";

  return {
    sessionId,
    attemptId,
    index,
    total,
    cardType: card.cardType,
    difficulty: card.difficulty,
    scenario: card.scenario,
    context: card.context,
    instructions: card.instructions,
    topLevelSkill,
    content: {
      prompt: parsed.content.prompt,
      passage: parsed.content.passage,
      transcript: parsed.content.transcript,
      options: parsed.content.options,
      minWords: parsed.content.minWords,
    },
  };
}

async function requireOwnedTargetLanguage(userId: string, languageId: string) {
  const owned = await getPrisma().userLanguage.findFirst({
    where: { userId, languageId },
    include: { language: true },
  });
  if (!owned) {
    throw new DomainError("FORBIDDEN", "That language is not one of your target languages.");
  }
  return owned;
}

export type { DiagnosticAnswer };
