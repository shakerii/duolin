import { describe, expect, it } from "vitest";
import { computeNextReview } from "./interval";
import { recallQualityFromOutcome } from "./quality";

const now = new Date("2026-12-26T12:00:00.000Z");

describe("recall quality mapping", () => {
  it("maps score, hints, and assistance onto the five recall outcomes", () => {
    expect(recallQualityFromOutcome({ score: 0.2, hintUsed: false, assistanceLevel: 0 })).toBe("INCORRECT");
    expect(recallQualityFromOutcome({ score: 0.55, hintUsed: false, assistanceLevel: 0 })).toBe("PARTIAL");
    expect(recallQualityFromOutcome({ score: 0.85, hintUsed: true, assistanceLevel: 1 })).toBe("ASSISTED");
    expect(recallQualityFromOutcome({ score: 0.85, hintUsed: false, assistanceLevel: 0 })).toBe("INDEPENDENT");
    expect(recallQualityFromOutcome({ score: 0.95, hintUsed: false, assistanceLevel: 0 })).toBe("HIGH_CONFIDENCE");
  });
});

describe("srs.v1 interval calculation", () => {
  it("schedules a shorter first interval after an incorrect recall than after independent success", () => {
    const incorrect = computeNextReview(null, "INCORRECT", now);
    const independent = computeNextReview(null, "INDEPENDENT", now);
    expect(incorrect.intervalDays).toBeLessThan(independent.intervalDays);
    expect(incorrect.consecutiveSuccesses).toBe(0);
    expect(independent.consecutiveSuccesses).toBe(1);
  });

  it("grows later intervals faster for high-confidence recall than for assisted recall", () => {
    const previous = {
      reviewCount: 2,
      consecutiveSuccesses: 2,
      intervalDays: 3,
      ease: 2.5,
    };
    const assisted = computeNextReview(previous, "ASSISTED", now);
    const highConfidence = computeNextReview(previous, "HIGH_CONFIDENCE", now);
    expect(assisted.intervalDays).toBeLessThan(highConfidence.intervalDays);
    expect(highConfidence.intervalDays).toBeGreaterThan(previous.intervalDays);
  });

  it("resets the interval after an incorrect later review", () => {
    const next = computeNextReview(
      { reviewCount: 3, consecutiveSuccesses: 3, intervalDays: 12, ease: 2.6 },
      "INCORRECT",
      now,
    );
    expect(next.intervalDays).toBe(1);
    expect(next.consecutiveSuccesses).toBe(0);
    expect(next.ease).toBeLessThan(2.6);
  });

  it("caps intervals and stores the next review timestamp from now", () => {
    const next = computeNextReview(
      { reviewCount: 8, consecutiveSuccesses: 8, intervalDays: 170, ease: 3 },
      "HIGH_CONFIDENCE",
      now,
    );
    expect(next.intervalDays).toBe(180);
    expect(next.nextReviewAt.getTime()).toBe(now.getTime() + 180 * 24 * 60 * 60 * 1000);
    expect(next.reviewCount).toBe(9);
  });
});
