function asStringList(value: unknown, max: number): string[] {
  if (Array.isArray(value)) {
    return value
      .flatMap((entry) => (typeof entry === "string" ? [entry.trim()] : []))
      .filter(Boolean)
      .slice(0, max);
  }
  if (typeof value === "string" && value.trim()) {
    return value
      .split(/\n+|;\s+/)
      .map((entry) => entry.trim())
      .filter(Boolean)
      .slice(0, max);
  }
  return [];
}

function asPractice(value: unknown): unknown {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return value;
  }
  const raw = value as Record<string, unknown>;
  const accepted = asStringList(raw.acceptedAnswers, 8);
  const expected = typeof raw.expectedAnswer === "string" ? raw.expectedAnswer.trim() : "";
  return {
    ...raw,
    acceptedAnswers: accepted.length > 0 ? accepted : expected ? [expected] : [],
  };
}

export function coerceTeachingOutput(value: unknown): unknown {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return value;
  }

  const raw = value as Record<string, unknown>;
  return {
    ...raw,
    examples: asStringList(raw.examples, 6),
    commonMistakes: asStringList(raw.commonMistakes, 4),
    practice: asPractice(raw.practice),
  };
}
