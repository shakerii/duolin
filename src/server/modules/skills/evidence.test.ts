import { describe, expect, it } from "vitest";
import { observedBehaviorFromEvaluation, polarityFromScore } from "./evidence";

describe("evidence helpers", () => {
  it("keeps polarity distinct from a passing score threshold", () => {
    expect(polarityFromScore(0.6)).toBe("POSITIVE");
    expect(polarityFromScore(0.59)).toBe("NEGATIVE");
  });

  it("prefers detected errors as the observed behavior", () => {
    expect(
      observedBehaviorFromEvaluation({
        detectedErrors: ["Blank b1 does not match an accepted form."],
        positiveObservations: [],
        learnerFeedback: "Some blanks need a different form.",
      }),
    ).toBe("Blank b1 does not match an accepted form.");
  });
});
