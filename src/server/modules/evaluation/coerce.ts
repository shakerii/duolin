function asStringList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value
      .flatMap((entry) => (typeof entry === "string" ? [entry.trim()] : []))
      .filter(Boolean)
      .slice(0, 12);
  }
  if (typeof value === "string" && value.trim()) {
    return value
      .split(/\n+|;\s+/)
      .map((entry) => entry.trim())
      .filter(Boolean)
      .slice(0, 12);
  }
  return [];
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
  };
}
