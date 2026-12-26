import type { UnofficialScoreMapping } from "./frameworks";

export type UnofficialGoalEstimate = {
  value: number;
  unitLabel: string;
  disclaimer: string;
  kind: UnofficialScoreMapping["kind"];
};

export function mapAbilityToUnofficialEstimate(
  mapping: UnofficialScoreMapping,
  ability: number,
): UnofficialGoalEstimate {
  const clampedAbility = Math.min(100, Math.max(0, ability));
  const ratio = clampedAbility / 100;
  let raw: number;

  switch (mapping.kind) {
    case "ielts-band":
      raw = ratio * mapping.max;
      break;
    case "toefl-total":
      raw = ratio * mapping.max;
      break;
    case "pte-score":
      raw = mapping.min + ratio * (mapping.max - mapping.min);
      break;
    case "cambridge-scale":
      raw = mapping.min + ratio * (mapping.max - mapping.min);
      break;
  }

  return {
    value: roundToStep(clamp(raw, mapping.min, mapping.max), mapping.step),
    unitLabel: mapping.unitLabel,
    disclaimer: mapping.disclaimer,
    kind: mapping.kind,
  };
}

export function skillAverage(values: number[]): number | null {
  if (values.length === 0) {
    return null;
  }
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function roundToStep(value: number, step: number): number {
  const rounded = Math.round(value / step) * step;
  return Number(rounded.toFixed(step < 1 ? 1 : 0));
}
