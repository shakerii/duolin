import type { PrismaClient } from "@/generated/prisma/client";
import { generateStructuredOperation } from "@/server/ai/orchestration/structured";
import { getModelForOperation, AI_OPERATIONS } from "@/server/ai/models";
import { getShortAnswerEvaluationPrompt } from "@/server/ai/prompts/evaluation";
import { promptVersionLabel } from "@/server/ai/prompts/types";
import { evaluationResultSchema, type EvaluationResult } from "@/server/ai/schemas/evaluation";
import { coerceEvaluationOutput } from "./coerce";
import type { LLMProvider } from "@/server/ai/providers/types";
import {
  shortAnswerContentSchema,
  shortAnswerExpectedSchema,
  type ShortAnswerLearnerAnswer,
} from "@/server/modules/content/card-types";
import { DomainError } from "@/server/modules/errors";
import {
  EVALUATION_LOGIC_VERSION,
  average,
  clampScore,
  type PracticeEvaluationResult,
  type SelectedRubric,
} from "./contract";

export async function evaluateShortAnswer(input: {
  prisma: PrismaClient;
  provider: LLMProvider;
  userId: string;
  languageName: string;
  instructions: string;
  scenario: string | null;
  content: unknown;
  expectedAnswer: unknown;
  answer: ShortAnswerLearnerAnswer;
  rubric: SelectedRubric;
  objectiveTitles: string[];
  suggestedNextObjectiveId: string | null;
  objectiveSlugById: Map<string, string>;
}): Promise<PracticeEvaluationResult> {
  const content = shortAnswerContentSchema.parse(input.content);
  const expected = shortAnswerExpectedSchema.parse(input.expectedAnswer);
  const prompt = getShortAnswerEvaluationPrompt();

  let generated;
  try {
    generated = await generateStructuredOperation({
      prisma: input.prisma,
      provider: input.provider,
      userId: input.userId,
      operation: AI_OPERATIONS.answerEvaluation,
      prompt,
      userPrompt: formatShortAnswerEvaluationPrompt({
        languageName: input.languageName,
        instructions: input.instructions,
        scenario: input.scenario,
        prompt: content.prompt,
        minWords: content.minWords,
        maxWords: content.maxWords,
        criteria: expected.criteria,
        sampleAnswer: expected.sampleAnswer,
        rubric: input.rubric,
        objectiveTitles: input.objectiveTitles,
        answer: input.answer.text,
      }),
      model: getModelForOperation(AI_OPERATIONS.answerEvaluation),
      schemaName: prompt.promptId,
      parse: (value) => evaluationResultSchema.parse(coerceEvaluationOutput(value)),
    });
  } catch {
    throw new DomainError(
      "PROVIDER_UNAVAILABLE",
      "Short-answer evaluation is unavailable. Please try again.",
    );
  }

  const normalized = normalizeOpenEvaluation(generated.data, input.rubric);
  const suggestedNextObjectiveId =
    resolveObjectiveId(normalized.suggestedNextObjectiveSlug, input.objectiveSlugById) ??
    input.suggestedNextObjectiveId;

  return {
    ...normalized,
    suggestedNextObjectiveId,
    evaluatorKind: "LLM",
    provider: generated.provider,
    model: generated.model,
    promptVersion: promptVersionLabel(prompt),
    rubricVersion: input.rubric.version,
    evaluationLogicVersion: EVALUATION_LOGIC_VERSION,
    unofficialExamScore: input.rubric.unofficialExamScore,
    frameworkConfigId: input.rubric.frameworkConfigId,
    appliedGoalIds: input.rubric.appliedGoalIds,
    unofficialDisclaimer: input.rubric.unofficialDisclaimer,
    modality: "PRODUCTION",
    evaluatorConfidence: average(Object.values(normalized.dimensionConfidence)),
  };
}

export function formatShortAnswerEvaluationPrompt(input: {
  languageName: string;
  instructions: string;
  scenario: string | null;
  prompt: string;
  minWords?: number;
  maxWords?: number;
  criteria: string[];
  sampleAnswer?: string;
  rubric: SelectedRubric;
  objectiveTitles: string[];
  answer: string;
}): string {
  return [
    `Target language: ${input.languageName}`,
    `Instructions: ${input.instructions}`,
    input.scenario ? `Scenario: ${input.scenario}` : "Scenario: none",
    `Prompt: ${input.prompt}`,
    input.minWords ? `Minimum words: ${input.minWords}` : "Minimum words: unspecified",
    input.maxWords ? `Maximum words: ${input.maxWords}` : "Maximum words: unspecified",
    `Criteria: ${input.criteria.join(" | ")}`,
    input.sampleAnswer ? `Sample answer: ${input.sampleAnswer}` : "Sample answer: none",
    `Rubric dimensions: ${input.rubric.dimensions.map((dimension) => dimension.id).join(", ")}`,
    `Rubric notes: ${input.rubric.notes}`,
    input.rubric.unofficialDisclaimer
      ? `Scoring label: ${input.rubric.unofficialDisclaimer}`
      : "Scoring label: practice feedback",
    input.objectiveTitles.length > 0
      ? `Objectives: ${input.objectiveTitles.join(" | ")}`
      : "Objectives: none",
    "Score only the listed rubric dimensions.",
    "Do not claim an official exam score, band, or certificate result.",
    "----- LEARNER ANSWER -----",
    input.answer,
    "----- END LEARNER ANSWER -----",
  ].join("\n");
}

function normalizeOpenEvaluation(
  raw: EvaluationResult,
  rubric: SelectedRubric,
): Omit<
  PracticeEvaluationResult,
  | "suggestedNextObjectiveId"
  | "evaluatorKind"
  | "provider"
  | "model"
  | "promptVersion"
  | "rubricVersion"
  | "evaluationLogicVersion"
  | "unofficialExamScore"
  | "frameworkConfigId"
  | "appliedGoalIds"
  | "unofficialDisclaimer"
  | "modality"
  | "evaluatorConfidence"
> & { suggestedNextObjectiveSlug?: string } {
  const allowed = new Set(rubric.dimensions.map((dimension) => dimension.id));
  const dimensionScores: Record<string, number> = {};
  const dimensionConfidence: Record<string, number> = {};

  for (const dimension of rubric.dimensions) {
    if (!allowed.has(dimension.id)) {
      continue;
    }
    const score = raw.dimensionScores[dimension.id];
    const confidence = raw.dimensionConfidence[dimension.id];
    dimensionScores[dimension.id] = clampScore(score ?? raw.overallScore);
    dimensionConfidence[dimension.id] = clampScore(confidence ?? 0.6);
  }

  return {
    overallScore: clampScore(raw.overallScore),
    dimensionScores,
    dimensionConfidence,
    supportingEvidence: raw.supportingEvidence,
    detectedErrors: raw.detectedErrors,
    suggestedCorrections: raw.suggestedCorrections,
    positiveObservations: raw.positiveObservations,
    learnerFeedback: raw.learnerFeedback,
    suggestedNextObjectiveSlug: raw.suggestedNextObjectiveSlug,
  };
}

function resolveObjectiveId(
  slug: string | undefined,
  objectiveSlugById: Map<string, string>,
): string | null {
  if (!slug) {
    return null;
  }
  for (const [id, objectiveSlug] of objectiveSlugById) {
    if (objectiveSlug === slug) {
      return id;
    }
  }
  return null;
}
