import type { Prisma, PrismaClient, TeachingMode } from "@/generated/prisma/client";
import { generateStructuredOperation } from "@/server/ai/orchestration/structured";
import { AI_OPERATIONS, getModelForOperation } from "@/server/ai/models";
import { getTeachingExplanationPrompt } from "@/server/ai/prompts/teaching";
import { promptVersionLabel } from "@/server/ai/prompts/types";
import { getLLMProvider } from "@/server/ai/providers/registry";
import type { LLMProvider } from "@/server/ai/providers/types";
import {
  teachingExplanationSchema,
  type TeachingExplanationPayload,
} from "@/server/ai/schemas/teaching";
import { getPrisma } from "@/server/db/client";
import { withTransaction } from "@/server/db/transaction";
import { DomainError } from "@/server/modules/errors";
import { getEvaluatedPracticeContext } from "@/server/modules/learning/service";
import { recordEvidenceAndUpdateSkillState } from "@/server/modules/skills/service";
import { coerceTeachingOutput } from "./coerce";
import { polarityFromScore, recordEvidenceContext } from "./evidence";
import { assertTeachingExplanationQuality } from "./quality";
import {
  identifyMistakeType,
  identifyTeachingObjective,
  selectTeachingStrategy,
} from "./identify";
import { scoreTeachingPractice } from "./practice";
import type { RequestTeachingInput, SubmitTeachingPracticeInput, TeachingModeInput } from "./schemas";

export type TeachingDeps = {
  prisma?: PrismaClient;
  provider?: LLMProvider;
};

const GENERATION_MODES = new Set<TeachingModeInput>([
  "SIMPLE",
  "DETAILED",
  "MORE_EXAMPLES",
  "PREFERRED_LANGUAGE",
  "ORIGINAL_LANGUAGE",
]);

export async function requestTeachingExplanation(
  userId: string,
  input: RequestTeachingInput,
  deps: TeachingDeps = {},
) {
  const prisma = deps.prisma ?? getPrisma();
  const provider = deps.provider ?? getLLMProvider();
  const practice = await getEvaluatedPracticeContext(userId, input.attemptId, { prisma });
  const languages = await loadTeachingLanguages(prisma, userId);
  const objective = identifyTeachingObjective({
    suggestedNextObjectiveId: practice.evaluation.suggestedNextObjectiveId,
    cardObjectives: practice.card.objectives,
  });
  const mistakeType = identifyMistakeType({
    cardType: practice.card.cardType,
    score: practice.evaluation.overallScore,
    detectedErrors: practice.evaluation.detectedErrors,
    hintUsed: practice.hintUsed,
  });
  const strategy = selectTeachingStrategy({
    mistakeType,
    detectedErrors: practice.evaluation.detectedErrors,
  });
  const skill = practice.card.skills[0] ?? null;
  const requestContext = await buildTeachingContext(prisma, {
    userId,
    practice,
    languages,
    objectiveTitle: objective?.title ?? practice.card.skills[0]?.name ?? "the current concept",
    mistakeType,
    strategy,
    skillId: skill?.id ?? null,
  });

  const session = await prisma.teachingSession.upsert({
    where: { userId_attemptId: { userId, attemptId: practice.attemptId } },
    update: {},
    create: {
      userId,
      attemptId: practice.attemptId,
      evaluationId: practice.evaluation.id,
      languageId: practice.languageId,
      skillId: skill?.id ?? null,
      objectiveId: objective?.id ?? null,
      explanationLanguageId: languages.explanation.id,
      originalLanguageId: languages.original?.id ?? null,
      mode: "SIMPLE",
      strategy,
      mistakeType,
      requestContext: requestContext as Prisma.InputJsonValue,
    },
    include: teachingSessionInclude,
  });

  if (!session.openedAt) {
    await prisma.teachingSession.update({
      where: { id: session.id },
      data: { openedAt: new Date() },
    });
  }

  const resolvedMode = resolveStoredMode(input.mode);
  const explanationLanguage = languageForMode(input.mode, languages, session);
  const existing = session.explanations.find(
    (row) => row.mode === resolvedMode && row.explanationLanguageId === explanationLanguage.id,
  );

  if (!existing && (GENERATION_MODES.has(input.mode) || session.explanations.length === 0)) {
    await generateAndStoreExplanation({
      prisma,
      provider,
      userId,
      sessionId: session.id,
      mode: resolvedMode,
      explanationLanguage,
      requestContext: {
        ...requestContext,
        teachingMode: input.mode === "ORIGINAL_LANGUAGE" || input.mode === "PREFERRED_LANGUAGE" ? input.mode : resolvedMode,
        explanationLanguage: explanationLanguage.name,
        explanationLanguageCode: explanationLanguage.code,
      },
    });
  } else if (input.mode === "PRACTICE" && session.explanations.length === 0) {
    throw new DomainError("CONFLICT", "Open an explanation before practicing this concept.");
  }

  const updated = await prisma.teachingSession.update({
    where: { id: session.id },
    data: { mode: input.mode },
    include: teachingSessionInclude,
  });

  return toPublicTeaching(updated, explanationLanguage);
}

export async function submitTeachingPractice(
  userId: string,
  input: SubmitTeachingPracticeInput,
  deps: TeachingDeps = {},
) {
  const prisma = deps.prisma ?? getPrisma();
  const session = await prisma.teachingSession.findFirst({
    where: { userId, attemptId: input.attemptId },
    include: teachingSessionInclude,
  });
  if (!session) {
    throw new DomainError("NOT_FOUND", "Open an explanation before submitting the concept check.");
  }
  if (!session.practiceCheck) {
    throw new DomainError("CONFLICT", "This explanation does not have a concept check yet.");
  }
  if (session.practiceCheck.submittedAt) {
    throw new DomainError("CONFLICT", "This concept check was already submitted.");
  }

  const acceptedAnswers = asStringList(session.practiceCheck.acceptedAnswers);
  const scored = scoreTeachingPractice({
    answer: input.answer,
    expectedAnswer: session.practiceCheck.expectedAnswer,
    acceptedAnswers,
  });
  const submittedAt = new Date();

  const saved = await withTransaction(async (tx) => {
    const current = await tx.teachingPracticeCheck.findUnique({
      where: { id: session.practiceCheck!.id },
    });
    if (!current) {
      throw new DomainError("NOT_FOUND", "Concept check not found.");
    }
    if (current.submittedAt) {
      throw new DomainError("CONFLICT", "This concept check was already submitted.");
    }

    const check = await tx.teachingPracticeCheck.update({
      where: { id: current.id },
      data: {
        rawAnswer: input.answer,
        score: scored.score,
        understood: scored.understood,
        feedback: scored.feedback,
        submittedAt,
      },
    });

    await tx.teachingSession.update({
      where: { id: session.id },
      data: {
        understanding: scored.understood ? "UNDERSTOOD" : "NOT_UNDERSTOOD",
        understoodAt: submittedAt,
        mode: "PRACTICE",
      },
    });

    if (session.skillId) {
      await recordEvidenceAndUpdateSkillState(tx, {
        userId,
        languageId: session.languageId,
        skillId: session.skillId,
        objectiveId: session.objectiveId,
        attemptId: session.attemptId,
        evaluationId: session.evaluationId,
        evidenceType: "TEACHING_CHECK",
        observedBehavior: scored.understood
          ? "The learner completed the teaching concept check."
          : "The teaching concept check was not yet understood.",
        polarity: polarityFromScore(scored.score),
        modality: "PRODUCTION",
        severity: Number(Math.abs(scored.score - 0.5).toFixed(3)),
        evaluatorConfidence: 0.45,
        hintUsed: true,
        assistanceLevel: 1,
        difficulty: 5,
        score: scored.score,
        context: recordEvidenceContext({
          teachingSessionId: session.id,
          mistakeType: session.mistakeType,
          strategy: session.strategy,
        }),
        evaluationVersion: "teaching-check.v1",
        assessedAt: submittedAt,
        isDiagnostic: false,
        reason: "Teaching concept check updated the skill estimate with assisted evidence.",
      });
    }

    return check;
  }, prisma);

  const updated = await prisma.teachingSession.findFirstOrThrow({
    where: { id: session.id },
    include: teachingSessionInclude,
  });
  const latestExplanation = updated.explanations[0];
  const explanationLanguage = await prisma.language.findUniqueOrThrow({
    where: { id: latestExplanation?.explanationLanguageId ?? updated.explanationLanguageId },
    select: { id: true, name: true, code: true, direction: true },
  });

  return {
    ...toPublicTeaching(updated, explanationLanguage),
    practiceResult: {
      score: saved.score,
      understood: saved.understood,
      feedback: saved.feedback,
    },
  };
}

const teachingSessionInclude = {
  explanations: { orderBy: { version: "desc" as const } },
  practiceCheck: true,
  explanationLanguage: { select: { id: true, name: true, code: true, direction: true } },
  originalLanguage: { select: { id: true, name: true, code: true, direction: true } },
};

async function generateAndStoreExplanation(input: {
  prisma: PrismaClient;
  provider: LLMProvider;
  userId: string;
  sessionId: string;
  mode: TeachingMode;
  explanationLanguage: { id: string; name: string; code: string };
  requestContext: Record<string, unknown>;
}) {
  const prompt = getTeachingExplanationPrompt();
  let generated;
  try {
    generated = await generateStructuredOperation({
      prisma: input.prisma,
      provider: input.provider,
      userId: input.userId,
      operation: AI_OPERATIONS.teachingExplanation,
      prompt,
      userPrompt: formatTeachingPrompt(input.requestContext),
      model: getModelForOperation(AI_OPERATIONS.teachingExplanation),
      schemaName: prompt.promptId,
      parse: (value) =>
        assertTeachingExplanationQuality(teachingExplanationSchema.parse(coerceTeachingOutput(value))),
    });
  } catch {
    throw new DomainError(
      "PROVIDER_UNAVAILABLE",
      "The explanation is unavailable. Evaluation feedback is still available.",
    );
  }

  const payload = generated.data;
  await withTransaction(async (tx) => {
    const latest = await tx.teachingExplanation.findFirst({
      where: { teachingSessionId: input.sessionId },
      orderBy: { version: "desc" },
      select: { version: true },
    });
    await tx.teachingExplanation.create({
      data: {
        teachingSessionId: input.sessionId,
        version: (latest?.version ?? 0) + 1,
        mode: input.mode,
        explanationLanguageId: input.explanationLanguage.id,
        payload: payload as unknown as Prisma.InputJsonValue,
        requestContext: input.requestContext as Prisma.InputJsonValue,
        promptVersion: promptVersionLabel(prompt),
        provider: generated.provider,
        model: generated.model,
      },
    });

    const existingCheck = await tx.teachingPracticeCheck.findUnique({
      where: { teachingSessionId: input.sessionId },
    });
    if (!existingCheck) {
      await tx.teachingPracticeCheck.create({
        data: {
          teachingSessionId: input.sessionId,
          prompt: payload.practice.prompt,
          expectedAnswer: payload.practice.expectedAnswer,
          acceptedAnswers: payload.practice.acceptedAnswers,
        },
      });
    } else if (!existingCheck.submittedAt) {
      await tx.teachingPracticeCheck.update({
        where: { id: existingCheck.id },
        data: {
          prompt: payload.practice.prompt,
          expectedAnswer: payload.practice.expectedAnswer,
          acceptedAnswers: payload.practice.acceptedAnswers,
        },
      });
    }
  }, input.prisma);
}

export function formatTeachingPrompt(context: Record<string, unknown>): string {
  const lines = [
    `Explanation language: ${String(context.explanationLanguage ?? "")}`,
    `Explanation language code: ${String(context.explanationLanguageCode ?? "")}`,
    `Target language: ${String(context.targetLanguage ?? "")}`,
    `Teaching mode: ${String(context.teachingMode ?? "SIMPLE")}`,
    `Teaching strategy: ${String(context.strategy ?? "")}`,
    `Mistake type: ${String(context.mistakeType ?? "")}`,
    `Objective: ${String(context.objective ?? "")}`,
    `Skills: ${joinList(context.skills)}`,
    `Topics: ${joinList(context.topics)}`,
    `Goals: ${joinList(context.goals)}`,
    `Skill estimate: ${String(context.skillEstimate ?? "unassessed")}`,
    `Prior mistakes: ${joinList(context.priorMistakes)}`,
    `Card type: ${String(context.cardType ?? "")}`,
    `Instructions: ${String(context.instructions ?? "")}`,
    context.scenario ? `Scenario: ${String(context.scenario)}` : "Scenario: none",
    `Prompt: ${String(context.prompt ?? "")}`,
    `Evaluation feedback: ${String(context.learnerFeedback ?? "")}`,
    `Detected errors: ${joinList(context.detectedErrors)}`,
    `Suggested corrections: ${joinList(context.suggestedCorrections)}`,
    "Do not re-score the original answer.",
    "----- LEARNER ANSWER -----",
    String(context.learnerAnswer ?? ""),
    "----- END LEARNER ANSWER -----",
  ];
  return lines.join("\n");
}

async function loadTeachingLanguages(prisma: PrismaClient, userId: string) {
  const profile = await prisma.learnerProfile.findUnique({
    where: { userId },
    include: {
      explanationLanguage: { select: { id: true, name: true, code: true, direction: true } },
      nativeLanguage: { select: { id: true, name: true, code: true, direction: true } },
    },
  });
  if (!profile?.explanationLanguage) {
    throw new DomainError("VALIDATION", "Set a preferred explanation language before requesting an explanation.");
  }
  return {
    explanation: profile.explanationLanguage,
    original: profile.nativeLanguage,
  };
}

function languageForMode(
  mode: TeachingModeInput,
  languages: {
    explanation: { id: string; name: string; code: string; direction: "LTR" | "RTL" };
    original: { id: string; name: string; code: string; direction: "LTR" | "RTL" } | null;
  },
  session?: {
    mode: TeachingMode;
    originalLanguage: { id: string; name: string; code: string; direction: "LTR" | "RTL" } | null;
  },
) {
  if (mode === "ORIGINAL_LANGUAGE" || (mode === "PRACTICE" && session?.mode === "ORIGINAL_LANGUAGE")) {
    return languages.original ?? session?.originalLanguage ?? languages.explanation;
  }
  return languages.explanation;
}

function resolveStoredMode(mode: TeachingModeInput): TeachingMode {
  if (mode === "PRACTICE" || mode === "PREFERRED_LANGUAGE") {
    return "SIMPLE";
  }
  if (mode === "ORIGINAL_LANGUAGE") {
    return "SIMPLE";
  }
  return mode;
}

async function buildTeachingContext(
  prisma: PrismaClient,
  input: {
    userId: string;
    practice: Awaited<ReturnType<typeof getEvaluatedPracticeContext>>;
    languages: Awaited<ReturnType<typeof loadTeachingLanguages>>;
    objectiveTitle: string;
    mistakeType: string;
    strategy: string;
    skillId: string | null;
  },
) {
  const [goals, skillState, priorMistakes] = await Promise.all([
    prisma.userLearningGoal.findMany({
      where: { userId: input.userId, languageId: input.practice.languageId },
      take: 6,
      include: { goal: { select: { name: true, category: true } } },
    }),
    input.skillId
      ? prisma.learnerSkillState.findUnique({
          where: {
            userId_languageId_skillId: {
              userId: input.userId,
              languageId: input.practice.languageId,
              skillId: input.skillId,
            },
          },
          select: { estimatedAbility: true, status: true },
        })
      : Promise.resolve(null),
    input.skillId
      ? prisma.skillEvidence.findMany({
          where: {
            userId: input.userId,
            languageId: input.practice.languageId,
            skillId: input.skillId,
            polarity: "NEGATIVE",
            evidenceType: { in: ["PRACTICE_ATTEMPT", "DIAGNOSTIC_ATTEMPT"] },
          },
          orderBy: { createdAt: "desc" },
          take: 3,
          select: { observedBehavior: true },
        })
      : Promise.resolve([]),
  ]);

  return {
    targetLanguage: input.practice.card.language.name,
    explanationLanguage: input.languages.explanation.name,
    explanationLanguageCode: input.languages.explanation.code,
    teachingMode: "SIMPLE",
    strategy: input.strategy,
    mistakeType: input.mistakeType,
    objective: input.objectiveTitle,
    skills: input.practice.card.skills.map((skill) => skill.name),
    topics: input.practice.card.topics.map((topic) => topic.name),
    goals: goals.map((row) => row.goal.name),
    skillEstimate: skillState
      ? `${skillState.status} estimate ${Math.round(skillState.estimatedAbility)}`
      : "unassessed",
    priorMistakes: priorMistakes.map((row) => row.observedBehavior),
    cardType: input.practice.card.cardType,
    instructions: input.practice.card.instructions,
    scenario: input.practice.card.scenario,
    prompt: publicPrompt(input.practice.card.content),
    learnerFeedback: input.practice.evaluation.learnerFeedback,
    detectedErrors: input.practice.evaluation.detectedErrors,
    suggestedCorrections: input.practice.evaluation.suggestedCorrections,
    learnerAnswer: formatLearnerAnswer(input.practice.rawAnswer),
  };
}

function toPublicTeaching(
  session: {
    id: string;
    attemptId: string;
    mode: TeachingMode;
    strategy: string;
    mistakeType: string;
    understanding: string;
    openedAt: Date | null;
    explanations: Array<{
      mode: TeachingMode;
      explanationLanguageId: string;
      payload: Prisma.JsonValue;
      promptVersion: string;
    }>;
    practiceCheck: {
      prompt: string;
      rawAnswer: string | null;
      score: number | null;
      understood: boolean | null;
      feedback: string | null;
      submittedAt: Date | null;
    } | null;
    explanationLanguage: { id: string; name: string; code: string; direction: "LTR" | "RTL" };
    originalLanguage: { id: string; name: string; code: string; direction: "LTR" | "RTL" } | null;
  },
  activeLanguage: { id: string; name: string; code: string; direction: "LTR" | "RTL" },
) {
  const storedMode =
    session.mode === "PRACTICE" || session.mode === "PREFERRED_LANGUAGE" || session.mode === "ORIGINAL_LANGUAGE"
      ? "SIMPLE"
      : session.mode;
  const explanation =
    session.mode === "PRACTICE"
      ? (session.explanations.find((row) => row.explanationLanguageId === activeLanguage.id) ??
        session.explanations[0])
      : (session.explanations.find(
          (row) => row.mode === storedMode && row.explanationLanguageId === activeLanguage.id,
        ) ??
        session.explanations.find((row) => row.explanationLanguageId === activeLanguage.id) ??
        session.explanations[0]);

  const payload = explanation
    ? teachingExplanationSchema.parse(coerceTeachingOutput(explanation.payload))
    : null;

  return {
    sessionId: session.id,
    attemptId: session.attemptId,
    mode: session.mode,
    strategy: session.strategy,
    mistakeType: session.mistakeType,
    understanding: session.understanding,
    opened: Boolean(session.openedAt),
    explanationLanguage: activeLanguage,
    originalLanguage: session.originalLanguage,
    preferredExplanationLanguage: session.explanationLanguage,
    promptVersion: explanation?.promptVersion ?? null,
    explanation: payload ? toPublicExplanation(payload, explanation?.mode ?? storedMode) : null,
    practice: session.practiceCheck
      ? {
          prompt: session.practiceCheck.prompt,
          submitted: Boolean(session.practiceCheck.submittedAt),
          rawAnswer: session.practiceCheck.rawAnswer,
          score: session.practiceCheck.score,
          understood: session.practiceCheck.understood,
          feedback: session.practiceCheck.feedback,
        }
      : null,
  };
}

function toPublicExplanation(payload: TeachingExplanationPayload, mode: TeachingMode) {
  const detailed = mode === "DETAILED" || mode === "MORE_EXAMPLES";
  return {
    title: payload.title,
    simpleExplanation: payload.simpleExplanation,
    detailedExplanation: detailed ? payload.detailedExplanation : null,
    whyProblematic: payload.whyProblematic,
    correctedVersion: payload.correctedVersion,
    comparison: payload.comparison,
    examples: mode === "MORE_EXAMPLES" || detailed ? payload.examples : payload.examples.slice(0, 1),
    commonMistakes: detailed ? payload.commonMistakes : payload.commonMistakes.slice(0, 1),
    whenUsed: detailed ? payload.whenUsed : null,
  };
}

function publicPrompt(content: { prompt: string; passage?: string; textWithBlanks?: string }): string {
  return content.passage ?? content.textWithBlanks ?? content.prompt;
}

function formatLearnerAnswer(answer: unknown): string {
  if (!answer || typeof answer !== "object") {
    return typeof answer === "string" ? answer : "";
  }
  if ("text" in answer && typeof answer.text === "string") {
    return answer.text;
  }
  if ("optionId" in answer && typeof answer.optionId === "string") {
    return `Selected option ${answer.optionId}`;
  }
  if ("blanks" in answer && Array.isArray(answer.blanks)) {
    return answer.blanks
      .flatMap((blank) =>
        blank && typeof blank === "object" && "value" in blank && typeof blank.value === "string"
          ? [blank.value]
          : [],
      )
      .join(" | ");
  }
  return JSON.stringify(answer);
}

function joinList(value: unknown): string {
  if (Array.isArray(value) && value.length > 0) {
    return value.map((item) => String(item)).join(" | ");
  }
  return "none";
}

function asStringList(value: Prisma.JsonValue): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}
