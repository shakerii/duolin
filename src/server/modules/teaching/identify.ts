export const TEACHING_MISTAKE_TYPES = [
  "RECOGNITION_ERROR",
  "FORM_ERROR",
  "PRODUCTION_GAP",
  "ASSISTED_SUCCESS",
  "REINFORCEMENT",
] as const;

export type TeachingMistakeType = (typeof TEACHING_MISTAKE_TYPES)[number];

export const TEACHING_STRATEGIES = [
  "DIRECT_EXPLANATION",
  "CONTRAST",
  "WORKED_EXAMPLE",
  "ERROR_REMEDIATION",
  "REINFORCEMENT",
] as const;

export type TeachingStrategyName = (typeof TEACHING_STRATEGIES)[number];

export function identifyMistakeType(input: {
  cardType: string;
  score: number;
  detectedErrors: string[];
  hintUsed: boolean;
}): TeachingMistakeType {
  const unsuccessful = input.score < 0.7 || input.detectedErrors.length > 0;
  if (!unsuccessful && input.hintUsed) {
    return "ASSISTED_SUCCESS";
  }
  if (!unsuccessful) {
    return "REINFORCEMENT";
  }
  if (input.cardType === "MULTIPLE_CHOICE") {
    return "RECOGNITION_ERROR";
  }
  if (input.cardType === "FILL_IN_THE_BLANK") {
    return "FORM_ERROR";
  }
  return "PRODUCTION_GAP";
}

export function selectTeachingStrategy(input: {
  mistakeType: TeachingMistakeType;
  detectedErrors: string[];
}): TeachingStrategyName {
  if (input.mistakeType === "REINFORCEMENT") {
    return "REINFORCEMENT";
  }
  if (input.mistakeType === "ASSISTED_SUCCESS") {
    return "DIRECT_EXPLANATION";
  }
  if (input.detectedErrors.length > 0 && input.mistakeType === "PRODUCTION_GAP") {
    return "ERROR_REMEDIATION";
  }
  if (input.mistakeType === "FORM_ERROR") {
    return "WORKED_EXAMPLE";
  }
  if (input.mistakeType === "RECOGNITION_ERROR") {
    return "CONTRAST";
  }
  return "DIRECT_EXPLANATION";
}

export function identifyTeachingObjective(input: {
  suggestedNextObjectiveId: string | null;
  cardObjectives: Array<{ id: string; title: string; slug: string }>;
}): { id: string; title: string; slug: string } | null {
  if (input.suggestedNextObjectiveId) {
    const suggested = input.cardObjectives.find((objective) => objective.id === input.suggestedNextObjectiveId);
    if (suggested) {
      return suggested;
    }
  }
  return input.cardObjectives[0] ?? null;
}
