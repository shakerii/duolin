import type { EvidencePolarity } from "@/generated/prisma/client";

export const EVIDENCE_POLARITY_THRESHOLD = 0.6;

export function polarityFromScore(score: number): EvidencePolarity {
  return score >= EVIDENCE_POLARITY_THRESHOLD ? "POSITIVE" : "NEGATIVE";
}

export function observedBehaviorFromEvaluation(input: {
  detectedErrors: string[];
  positiveObservations: string[];
  learnerFeedback: string;
}): string {
  if (input.detectedErrors.length > 0) {
    return input.detectedErrors.slice(0, 4).join(" ");
  }
  if (input.positiveObservations.length > 0) {
    return input.positiveObservations.slice(0, 3).join(" ");
  }
  return input.learnerFeedback;
}

export function normalizeErrorPattern(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ").slice(0, 160);
}

export type AttemptEvidenceContext = {
  kind: "PRACTICE" | "DIAGNOSTIC";
  cardId: string;
  cardType: string;
  hintUsed: boolean;
  assistanceLevel: number;
  difficulty: number;
  score: number;
  detectedErrors: string[];
  errorPatterns: string[];
  topicIds: string[];
  topicSlugs: string[];
  diagnosticSessionId?: string;
};

export function buildAttemptEvidenceContext(input: AttemptEvidenceContext): AttemptEvidenceContext {
  return {
    ...input,
    detectedErrors: input.detectedErrors.slice(0, 8),
    errorPatterns: input.errorPatterns.slice(0, 8),
    topicIds: [...new Set(input.topicIds)],
    topicSlugs: [...new Set(input.topicSlugs)],
  };
}
