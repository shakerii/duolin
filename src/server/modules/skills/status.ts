import type { LearnerSkillStatus, SkillTrend } from "@/generated/prisma/client";

export const SKILL_STATUS_THRESHOLDS = {
  learningAbility: 45,
  strongAbility: 75,
  strongConfidence: 0.55,
  strongEvidenceCount: 2,
} as const;

export type SkillStatusInput = {
  estimatedAbility: number;
  confidence: number;
  evidenceCount: number;
};

export function deriveSkillStatus(input: SkillStatusInput): LearnerSkillStatus {
  if (input.evidenceCount <= 0) {
    return "UNASSESSED";
  }

  if (
    input.estimatedAbility >= SKILL_STATUS_THRESHOLDS.strongAbility &&
    input.confidence >= SKILL_STATUS_THRESHOLDS.strongConfidence &&
    input.evidenceCount >= SKILL_STATUS_THRESHOLDS.strongEvidenceCount
  ) {
    return "STRONG";
  }

  if (input.estimatedAbility < SKILL_STATUS_THRESHOLDS.learningAbility) {
    return "LEARNING";
  }

  return "DEVELOPING";
}

export function deriveSkillTrend(previousAbility: number | null, nextAbility: number): SkillTrend {
  if (previousAbility === null) {
    return "UNKNOWN";
  }

  const delta = nextAbility - previousAbility;
  if (delta >= 3) {
    return "IMPROVING";
  }
  if (delta <= -3) {
    return "DECLINING";
  }
  return "STABLE";
}
