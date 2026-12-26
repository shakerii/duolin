const MAX_LIST_ITEM_CHARS = 400;
const MAX_FEEDBACK_CHARS = 1200;
const MAX_OBJECTIVE_SLUG_CHARS = 80;

function clip(value: string, maxChars: number): string {
  if (value.length <= maxChars) {
    return value;
  }
  return value.slice(0, maxChars).trimEnd();
}

function asStringList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value
      .flatMap((entry) => (typeof entry === "string" ? [clip(entry.trim(), MAX_LIST_ITEM_CHARS)] : []))
      .filter(Boolean)
      .slice(0, 12);
  }
  if (typeof value === "string" && value.trim()) {
    return value
      .split(/\n+|;\s+/)
      .map((entry) => clip(entry.trim(), MAX_LIST_ITEM_CHARS))
      .filter(Boolean)
      .slice(0, 12);
  }
  return [];
}

function asClippedString(value: unknown, maxChars: number): unknown {
  if (typeof value !== "string") {
    return value;
  }
  const trimmed = value.trim();
  return trimmed ? clip(trimmed, maxChars) : value;
}

function asScore(value: unknown): number | undefined {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return undefined;
  }
  if (value > 1 && value <= 100) {
    return Number((value / 100).toFixed(3));
  }
  return value;
}

function asScoreMap(value: unknown): Record<string, number> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }
  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>).flatMap(([key, nested]) => {
      const score = asScore(nested);
      return score === undefined ? [] : [[key, score]];
    }),
  );
}

export function coerceEvaluationOutput(value: unknown): unknown {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return value;
  }

  const raw = value as Record<string, unknown>;
  return {
    ...raw,
    overallScore: asScore(raw.overallScore) ?? raw.overallScore,
    dimensionScores: asScoreMap(raw.dimensionScores),
    dimensionConfidence: asScoreMap(raw.dimensionConfidence),
    supportingEvidence: asStringList(raw.supportingEvidence),
    detectedErrors: asStringList(raw.detectedErrors),
    suggestedCorrections: asStringList(raw.suggestedCorrections),
    positiveObservations: asStringList(raw.positiveObservations),
    learnerFeedback: asClippedString(raw.learnerFeedback, MAX_FEEDBACK_CHARS),
    suggestedNextObjectiveSlug: asClippedString(
      raw.suggestedNextObjectiveSlug,
      MAX_OBJECTIVE_SLUG_CHARS,
    ),
  };
}
