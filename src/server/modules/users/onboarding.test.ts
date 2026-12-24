import { describe, expect, it } from "vitest";
import { deriveOnboardingState } from "./onboarding";

describe("deriveOnboardingState", () => {
  it("starts incomplete users on the welcome step", () => {
    expect(
      deriveOnboardingState({
        onboardingStep: 0,
        onboardingCompletedAt: null,
      }),
    ).toEqual({
      status: "not_started",
      step: 0,
      stepCount: 5,
      completed: false,
      completedAt: null,
    });
  });

  it("treats a completion timestamp as finished onboarding", () => {
    const completedAt = new Date("2026-12-24T00:00:00.000Z");
    expect(
      deriveOnboardingState({
        onboardingStep: 0,
        onboardingCompletedAt: completedAt,
      }),
    ).toMatchObject({
      status: "completed",
      completed: true,
      completedAt,
      step: 5,
    });
  });
});
