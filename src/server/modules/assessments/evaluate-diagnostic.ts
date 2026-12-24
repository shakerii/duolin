import {
  diagnosticExpectedAnswerSchema,
  diagnosticItemContentSchema,
  type DiagnosticAnswer,
  type DiagnosticExpectedAnswer,
  type DiagnosticItemContent,
} from "./diagnostic-item";

export const DIAGNOSTIC_EVALUATION_VERSION = "diagnostic-eval.v1";
export const DIAGNOSTIC_RUBRIC_VERSION = "diagnostic-rubric.v1";

export type DiagnosticEvaluationResult = {
  overallScore: number;
  dimensionScores: Record<string, number>;
  dimensionConfidence: Record<string, number>;
  supportingEvidence: string[];
  detectedErrors: string[];
  suggestedCorrections: string[];
  positiveObservations: string[];
  learnerFeedback: string;
  evaluatorConfidence: number;
  modality: "RECOGNITION" | "PRODUCTION";
};

function normalizeText(value: string): string {
  return value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{Letter}\p{Number}\s]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function wordCount(value: string): number {
  const normalized = normalizeText(value);
  return normalized ? normalized.split(" ").length : 0;
}

function keywordCoverage(answer: string, keywords: readonly string[]): number {
  if (keywords.length === 0) {
    return 0;
  }

  const haystack = normalizeText(answer);
  const hits = keywords.filter((keyword) => haystack.includes(normalizeText(keyword))).length;
  return hits / keywords.length;
}

export function parseDiagnosticItem(content: unknown, expectedAnswer: unknown): {
  content: DiagnosticItemContent;
  expected: DiagnosticExpectedAnswer;
} {
  return {
    content: diagnosticItemContentSchema.parse(content),
    expected: diagnosticExpectedAnswerSchema.parse(expectedAnswer ?? {}),
  };
}

export function evaluateDiagnosticAnswer(input: {
  cardType: string;
  content: DiagnosticItemContent;
  expected: DiagnosticExpectedAnswer;
  answer: DiagnosticAnswer;
}): DiagnosticEvaluationResult {
  if (input.content.options && input.expected.correctOptionId) {
    if (!("optionId" in input.answer)) {
      return closedResult(0, "Choose one of the listed answers.", 0.9, [
        "The response did not select an option.",
      ]);
    }

    const correct = input.answer.optionId === input.expected.correctOptionId;
    return closedResult(
      correct ? 1 : 0,
      correct ? "That matches the source material." : "That choice does not match the source material.",
      0.92,
      correct ? [] : ["The selected option does not match the prompt."],
    );
  }

  if (!("text" in input.answer)) {
    return productionResult(0, 0.4, "Write a response in the target language.", [
      "The response was not written text.",
    ]);
  }

  const text = input.answer.text;
  const minWords = input.expected.minWords ?? input.content.minWords ?? 20;
  const words = wordCount(text);
  const lengthScore = clamp01(words / minWords);
  const keywords = input.expected.keywords ?? [];
  const coverage = keywords.length > 0 ? keywordCoverage(text, keywords) : lengthScore;
  const accepted = input.expected.acceptedAnswers ?? [];
  const acceptedHit = accepted.some((candidate) => normalizeText(candidate) === normalizeText(text));
  const score = acceptedHit ? 1 : clamp01(lengthScore * 0.45 + coverage * 0.55);
  const confidence = acceptedHit ? 0.7 : 0.55;

  const errors: string[] = [];
  if (words < minWords) {
    errors.push(`The response is shorter than the ${minWords}-word sample requested.`);
  }
  if (keywords.length > 0 && coverage < 0.5) {
    errors.push("The response leaves out several expected ideas from the scenario.");
  }

  return productionResult(
    score,
    confidence,
    score >= 0.7
      ? "This sample covers the scenario well enough for an initial estimate."
      : "This sample is usable, but it is incomplete for a confident estimate.",
    errors,
  );
}

function closedResult(
  score: number,
  feedback: string,
  confidence: number,
  errors: string[],
): DiagnosticEvaluationResult {
  return {
    overallScore: score,
    dimensionScores: { recognition: score },
    dimensionConfidence: { recognition: confidence },
    supportingEvidence: [feedback],
    detectedErrors: errors,
    suggestedCorrections: [],
    positiveObservations: score >= 1 ? ["The selected answer matches the source."] : [],
    learnerFeedback: feedback,
    evaluatorConfidence: confidence,
    modality: "RECOGNITION",
  };
}

function productionResult(
  score: number,
  confidence: number,
  feedback: string,
  errors: string[],
): DiagnosticEvaluationResult {
  return {
    overallScore: Number(score.toFixed(3)),
    dimensionScores: { production: Number(score.toFixed(3)) },
    dimensionConfidence: { production: confidence },
    supportingEvidence: [feedback],
    detectedErrors: errors,
    suggestedCorrections: [],
    positiveObservations: score >= 0.7 ? ["The response addresses the scenario."] : [],
    learnerFeedback: feedback,
    evaluatorConfidence: confidence,
    modality: "PRODUCTION",
  };
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}
