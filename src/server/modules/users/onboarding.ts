export const ONBOARDING_WELCOME_STEP = 0;
export const ONBOARDING_COMPLETE_STEP = 1;
export const ONBOARDING_STEP_COUNT = 1;

export type OnboardingStatus = "not_started" | "in_progress" | "completed";

export type OnboardingState = {
  status: OnboardingStatus;
  step: number;
  stepCount: number;
  completed: boolean;
  completedAt: Date | null;
};

export function deriveOnboardingState(input: {
  onboardingStep: number;
  onboardingCompletedAt: Date | null;
}): OnboardingState {
  const completed = input.onboardingCompletedAt !== null;
  const step = completed ? ONBOARDING_COMPLETE_STEP : Math.max(0, input.onboardingStep);

  return {
    status: completed ? "completed" : step > ONBOARDING_WELCOME_STEP ? "in_progress" : "not_started",
    step,
    stepCount: ONBOARDING_STEP_COUNT,
    completed,
    completedAt: input.onboardingCompletedAt,
  };
}
