import { describe, expect, it } from "vitest";
import { identifyMistakeType, identifyTeachingObjective, selectTeachingStrategy } from "./identify";

describe("teaching identification", () => {
  it("treats a wrong multiple-choice answer as a recognition error", () => {
    expect(
      identifyMistakeType({
        cardType: "MULTIPLE_CHOICE",
        score: 0,
        detectedErrors: ["The selected option is not supported by the prompt."],
        hintUsed: false,
      }),
    ).toBe("RECOGNITION_ERROR");
  });

  it("uses reinforcement when the original answer succeeded independently", () => {
    expect(
      identifyMistakeType({
        cardType: "SHORT_ANSWER",
        score: 0.86,
        detectedErrors: [],
        hintUsed: false,
      }),
    ).toBe("REINFORCEMENT");
  });

  it("selects contrast for recognition errors and remediation for production gaps", () => {
    expect(selectTeachingStrategy({ mistakeType: "RECOGNITION_ERROR", detectedErrors: ["wrong option"] })).toBe(
      "CONTRAST",
    );
    expect(selectTeachingStrategy({ mistakeType: "PRODUCTION_GAP", detectedErrors: ["missing next step"] })).toBe(
      "ERROR_REMEDIATION",
    );
  });

  it("prefers the evaluation's suggested objective when it belongs to the card", () => {
    const objective = identifyTeachingObjective({
      suggestedNextObjectiveId: "obj-2",
      cardObjectives: [
        { id: "obj-1", title: "First", slug: "first" },
        { id: "obj-2", title: "Second", slug: "second" },
      ],
    });
    expect(objective?.id).toBe("obj-2");
  });
});
