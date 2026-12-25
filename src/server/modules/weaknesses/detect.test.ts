import { describe, expect, it } from "vitest";
import { detectWeakness, observationWeight, type DetectorEvidence } from "./detect";

const now = new Date("2026-12-25T12:00:00.000Z");

function evidence(partial: Partial<DetectorEvidence> & Pick<DetectorEvidence, "id" | "polarity">): DetectorEvidence {
  return {
    modality: "PRODUCTION",
    score: partial.polarity === "POSITIVE" ? 0.9 : 0.2,
    difficulty: 5,
    evaluatorConfidence: 0.9,
    hintUsed: false,
    assistanceLevel: 0,
    createdAt: now,
    cardType: "SHORT_ANSWER",
    topicIds: ["topic-a"],
    errorPatterns: partial.polarity === "NEGATIVE" ? ["verb tense is inconsistent"] : [],
    objectiveId: null,
    ...partial,
  };
}

function daysAgo(days: number): Date {
  return new Date(now.getTime() - days * 86_400_000);
}

describe("detectWeakness", () => {
  it("does not create a hypothesis from one isolated mistake", () => {
    const result = detectWeakness({
      evidence: [
        evidence({ id: "n1", polarity: "NEGATIVE" }),
        evidence({ id: "p1", polarity: "POSITIVE", cardType: "MULTIPLE_CHOICE", topicIds: ["topic-b"] }),
      ],
      current: null,
      now,
      skillName: "Writing",
    });
    expect(result).toBeNull();
  });

  it("suspects a weakness after multiple unsuccessful observations without confirming it", () => {
    const result = detectWeakness({
      evidence: [
        evidence({ id: "n1", polarity: "NEGATIVE", createdAt: daysAgo(1) }),
        evidence({ id: "n2", polarity: "NEGATIVE", createdAt: daysAgo(2), cardType: "FILL_IN_THE_BLANK" }),
      ],
      current: null,
      now,
      skillName: "Writing",
    });
    expect(result?.status).toBe("SUSPECTED");
    expect(result?.negativeCount).toBe(2);
  });

  it("confirms a weakness only after repeated unsuccessful observations", () => {
    const result = detectWeakness({
      evidence: [
        evidence({ id: "n1", polarity: "NEGATIVE", createdAt: daysAgo(1) }),
        evidence({ id: "n2", polarity: "NEGATIVE", createdAt: daysAgo(2), topicIds: ["topic-b"] }),
        evidence({
          id: "n3",
          polarity: "NEGATIVE",
          createdAt: daysAgo(3),
          cardType: "FILL_IN_THE_BLANK",
        }),
      ],
      current: null,
      now,
      skillName: "Writing",
    });
    expect(result?.status).toBe("CONFIRMED");
    expect(result?.repeatedPatterns).toContain("verb tense is inconsistent");
    expect(result?.productionNegatives).toBe(3);
  });

  it("lowers confidence when positive and negative evidence conflict", () => {
    const consistent = detectWeakness({
      evidence: [
        evidence({ id: "n1", polarity: "NEGATIVE" }),
        evidence({ id: "n2", polarity: "NEGATIVE", createdAt: daysAgo(1) }),
        evidence({ id: "n3", polarity: "NEGATIVE", createdAt: daysAgo(2) }),
      ],
      current: null,
      now,
      skillName: "Writing",
    });
    const conflicted = detectWeakness({
      evidence: [
        evidence({ id: "n1", polarity: "NEGATIVE" }),
        evidence({ id: "n2", polarity: "NEGATIVE", createdAt: daysAgo(1) }),
        evidence({ id: "n3", polarity: "NEGATIVE", createdAt: daysAgo(2) }),
        evidence({ id: "p1", polarity: "POSITIVE", createdAt: daysAgo(0.5), errorPatterns: [] }),
        evidence({
          id: "p2",
          polarity: "POSITIVE",
          createdAt: daysAgo(1.5),
          cardType: "MULTIPLE_CHOICE",
          topicIds: ["topic-b"],
          errorPatterns: [],
        }),
      ],
      current: {
        status: "SUSPECTED",
        confidence: 0.6,
        resolvedAt: null,
        lastObservedAt: daysAgo(2),
      },
      now,
      skillName: "Writing",
    });
    expect(consistent?.confidence).toBeGreaterThan(conflicted?.confidence ?? 1);
    expect(conflicted?.reasons.some((reason) => reason.includes("Conflicting"))).toBe(true);
  });

  it("does not treat hinted success as independent evidence for resolution", () => {
    const result = detectWeakness({
      evidence: [
        evidence({ id: "n1", polarity: "NEGATIVE", createdAt: daysAgo(6) }),
        evidence({ id: "n2", polarity: "NEGATIVE", createdAt: daysAgo(5) }),
        evidence({ id: "n3", polarity: "NEGATIVE", createdAt: daysAgo(4) }),
        evidence({
          id: "p1",
          polarity: "POSITIVE",
          createdAt: daysAgo(3),
          hintUsed: true,
          assistanceLevel: 1,
          errorPatterns: [],
        }),
        evidence({
          id: "p2",
          polarity: "POSITIVE",
          createdAt: daysAgo(2),
          hintUsed: true,
          assistanceLevel: 1,
          cardType: "MULTIPLE_CHOICE",
          topicIds: ["topic-b"],
          errorPatterns: [],
        }),
        evidence({
          id: "p3",
          polarity: "POSITIVE",
          createdAt: daysAgo(1),
          hintUsed: true,
          assistanceLevel: 1,
          cardType: "FILL_IN_THE_BLANK",
          topicIds: ["topic-c"],
          errorPatterns: [],
        }),
      ],
      current: {
        status: "CONFIRMED",
        confidence: 0.7,
        resolvedAt: null,
        lastObservedAt: daysAgo(4),
      },
      now,
      skillName: "Writing",
    });
    expect(result?.status).not.toBe("RESOLVED");
  });

  it("resolves only after consistent independent success across contexts", () => {
    const oneSuccess = detectWeakness({
      evidence: [
        evidence({ id: "n1", polarity: "NEGATIVE", createdAt: daysAgo(5) }),
        evidence({ id: "n2", polarity: "NEGATIVE", createdAt: daysAgo(4) }),
        evidence({ id: "n3", polarity: "NEGATIVE", createdAt: daysAgo(3) }),
        evidence({ id: "p1", polarity: "POSITIVE", createdAt: daysAgo(1), errorPatterns: [] }),
      ],
      current: {
        status: "CONFIRMED",
        confidence: 0.7,
        resolvedAt: null,
        lastObservedAt: daysAgo(3),
      },
      now,
      skillName: "Writing",
    });
    expect(oneSuccess?.status).not.toBe("RESOLVED");

    const resolved = detectWeakness({
      evidence: [
        evidence({ id: "n1", polarity: "NEGATIVE", createdAt: daysAgo(8) }),
        evidence({ id: "n2", polarity: "NEGATIVE", createdAt: daysAgo(7) }),
        evidence({ id: "n3", polarity: "NEGATIVE", createdAt: daysAgo(6) }),
        evidence({ id: "p1", polarity: "POSITIVE", createdAt: daysAgo(3), errorPatterns: [] }),
        evidence({
          id: "p2",
          polarity: "POSITIVE",
          createdAt: daysAgo(2),
          cardType: "MULTIPLE_CHOICE",
          topicIds: ["topic-b"],
          errorPatterns: [],
        }),
        evidence({
          id: "p3",
          polarity: "POSITIVE",
          createdAt: daysAgo(1),
          cardType: "FILL_IN_THE_BLANK",
          topicIds: ["topic-c"],
          errorPatterns: [],
        }),
      ],
      current: {
        status: "CONFIRMED",
        confidence: 0.7,
        resolvedAt: null,
        lastObservedAt: daysAgo(6),
      },
      now,
      skillName: "Writing",
    });
    expect(resolved?.status).toBe("RESOLVED");
  });

  it("weights recent evidence more than older evidence", () => {
    const recent = observationWeight(evidence({ id: "r", polarity: "NEGATIVE", createdAt: daysAgo(1) }), now);
    const older = observationWeight(evidence({ id: "o", polarity: "NEGATIVE", createdAt: daysAgo(28) }), now);
    expect(recent).toBeGreaterThan(older);
  });

  it("marks a resolved weakness for reassessment after the configured interval", () => {
    const result = detectWeakness({
      evidence: [
        evidence({ id: "p1", polarity: "POSITIVE", createdAt: daysAgo(30), errorPatterns: [] }),
        evidence({
          id: "p2",
          polarity: "POSITIVE",
          createdAt: daysAgo(29),
          cardType: "MULTIPLE_CHOICE",
          errorPatterns: [],
        }),
      ],
      current: {
        status: "RESOLVED",
        confidence: 0.6,
        resolvedAt: daysAgo(22),
        lastObservedAt: daysAgo(29),
      },
      now,
      skillName: "Writing",
    });
    expect(result?.status).toBe("REASSESSMENT_REQUIRED");
  });

  it("records recognition and production separately in the explanation", () => {
    const result = detectWeakness({
      evidence: [
        evidence({ id: "n1", polarity: "NEGATIVE", modality: "RECOGNITION", cardType: "MULTIPLE_CHOICE" }),
        evidence({
          id: "n2",
          polarity: "NEGATIVE",
          modality: "PRODUCTION",
          createdAt: daysAgo(1),
        }),
        evidence({
          id: "n3",
          polarity: "NEGATIVE",
          modality: "PRODUCTION",
          createdAt: daysAgo(2),
          cardType: "FILL_IN_THE_BLANK",
        }),
      ],
      current: null,
      now,
      skillName: "Grammar",
    });
    expect(result?.recognitionNegatives).toBe(1);
    expect(result?.productionNegatives).toBe(2);
    expect(result?.summary).toContain("recognition and production");
  });
});
