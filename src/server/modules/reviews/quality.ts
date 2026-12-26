import type { RecallQuality } from "@/generated/prisma/client";
import { RECALL_SCORE_THRESHOLDS } from "./config";

export function recallQualityFromOutcome(input: {
  score: number;
  hintUsed: boolean;
  assistanceLevel: number;
}): RecallQuality {
  if (input.score < RECALL_SCORE_THRESHOLDS.incorrectBelow) {
    return "INCORRECT";
  }
  if (input.score < RECALL_SCORE_THRESHOLDS.partialBelow) {
    return "PARTIAL";
  }
  if (input.hintUsed || input.assistanceLevel > 0) {
    return "ASSISTED";
  }
  if (input.score >= RECALL_SCORE_THRESHOLDS.highConfidenceAt) {
    return "HIGH_CONFIDENCE";
  }
  return "INDEPENDENT";
}
