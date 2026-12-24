import { describe, expect, it } from "vitest";
import { deriveSkillStatus, deriveSkillTrend } from "./status";
import { applyEvidenceToSkillState } from "./update-state";

describe("deriveSkillStatus", () => {
  it("keeps skills without evidence unassessed", () => {
    expect(deriveSkillStatus({ estimatedAbility: 0, confidence: 0, evidenceCount: 0 })).toBe("UNASSESSED");
  });

  it("derives learning, developing, and strong from explicit thresholds", () => {
    expect(deriveSkillStatus({ estimatedAbility: 30, confidence: 0.4, evidenceCount: 1 })).toBe("LEARNING");
    expect(deriveSkillStatus({ estimatedAbility: 60, confidence: 0.4, evidenceCount: 1 })).toBe("DEVELOPING");
    expect(deriveSkillStatus({ estimatedAbility: 80, confidence: 0.7, evidenceCount: 2 })).toBe("STRONG");
  });
});

describe("applyEvidenceToSkillState", () => {
  it("creates an initial estimate from the first diagnostic score", () => {
    const next = applyEvidenceToSkillState(null, {
      score: 0.8,
      evaluatorConfidence: 0.9,
      hintUsed: false,
      polarity: "POSITIVE",
    });

    expect(next.estimatedAbility).toBe(80);
    expect(next.evidenceCount).toBe(1);
    expect(next.status).toBe("DEVELOPING");
    expect(deriveSkillTrend(null, next.estimatedAbility)).toBe("UNKNOWN");
  });
});
