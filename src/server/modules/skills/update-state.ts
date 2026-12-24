import { deriveSkillStatus, deriveSkillTrend } from "./status";

export type SkillStateSnapshot = {
  estimatedAbility: number;
  confidence: number;
  evidenceCount: number;
};

export type SkillEvidenceSignal = {
  score: number;
  evaluatorConfidence: number;
  hintUsed: boolean;
  polarity: "POSITIVE" | "NEGATIVE";
};

export type SkillStateUpdate = SkillStateSnapshot & {
  status: ReturnType<typeof deriveSkillStatus>;
  trend: ReturnType<typeof deriveSkillTrend>;
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function applyEvidenceToSkillState(
  current: SkillStateSnapshot | null,
  evidence: SkillEvidenceSignal,
): SkillStateUpdate {
  const observedAbility = clamp(evidence.score, 0, 1) * 100;
  const assistanceWeight = evidence.hintUsed ? 0.5 : 1;
  const alpha = clamp(0.25 + 0.2 * evidence.evaluatorConfidence, 0.2, 0.5) * assistanceWeight;

  const previousAbility = current?.estimatedAbility ?? null;
  const nextAbility =
    current === null || current.evidenceCount === 0
      ? observedAbility
      : current.estimatedAbility * (1 - alpha) + observedAbility * alpha;

  const nextCount = (current?.evidenceCount ?? 0) + 1;
  const conflictPenalty =
    current && current.evidenceCount > 0 && evidence.polarity === "NEGATIVE" && current.estimatedAbility >= 60
      ? 0.08
      : 0;
  const nextConfidence = clamp(
    0.18 + nextCount * 0.12 * evidence.evaluatorConfidence * assistanceWeight - conflictPenalty,
    0,
    1,
  );

  const snapshot = {
    estimatedAbility: Number(nextAbility.toFixed(2)),
    confidence: Number(nextConfidence.toFixed(3)),
    evidenceCount: nextCount,
  };

  return {
    ...snapshot,
    status: deriveSkillStatus(snapshot),
    trend: deriveSkillTrend(previousAbility, snapshot.estimatedAbility),
  };
}
