export const EVALUATION_LOGIC_VERSION = "practice-eval.v1";
export const MULTIPLE_CHOICE_RUBRIC_VERSION = "practice-mc.v1";
export const FILL_IN_THE_BLANK_RUBRIC_VERSION = "practice-fitb.v1";
export const SHORT_ANSWER_RUBRIC_VERSION = "practice-short-answer.v1";

export const UNASSESSABLE_BY_CARD_TYPE = {
  MULTIPLE_CHOICE: [
    "pronunciation",
    "fluency",
    "spoken-production",
    "listening-comprehension",
    "writing-production",
  ],
  FILL_IN_THE_BLANK: [
    "pronunciation",
    "fluency",
    "spoken-production",
    "listening-comprehension",
  ],
  SHORT_ANSWER: ["pronunciation", "fluency", "spoken-production", "listening-comprehension"],
} as const;

export type RubricDimension = {
  id: string;
  label: string;
};

export type SelectedRubric = {
  version: string;
  dimensions: RubricDimension[];
  notes: string;
  unofficialExamScore: boolean;
  frameworkConfigId: string | null;
  appliedGoalIds: string[];
  unofficialDisclaimer: string | null;
};

export type PracticeEvaluationResult = {
  overallScore: number;
  dimensionScores: Record<string, number>;
  dimensionConfidence: Record<string, number>;
  supportingEvidence: string[];
  detectedErrors: string[];
  suggestedCorrections: string[];
  positiveObservations: string[];
  learnerFeedback: string;
  suggestedNextObjectiveId: string | null;
  evaluatorKind: "DETERMINISTIC" | "LLM" | "HYBRID";
  provider: string | null;
  model: string | null;
  promptVersion: string | null;
  rubricVersion: string;
  evaluationLogicVersion: string;
  unofficialExamScore: boolean;
  frameworkConfigId: string | null;
  appliedGoalIds: string[];
  unofficialDisclaimer: string | null;
  modality: "RECOGNITION" | "PRODUCTION" | "MIXED";
  evaluatorConfidence: number;
};

export function clampScore(value: number): number {
  return Math.min(1, Math.max(0, Number(value.toFixed(3))));
}

export function average(values: number[]): number {
  if (values.length === 0) {
    return 0;
  }
  return clampScore(values.reduce((sum, value) => sum + value, 0) / values.length);
}
