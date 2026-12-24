export const ONBOARDING_WELCOME_STEP = 0;
export const ONBOARDING_LANGUAGES_STEP = 1;
export const ONBOARDING_GOALS_STEP = 2;
export const ONBOARDING_TOPICS_STEP = 3;
export const ONBOARDING_DIAGNOSTIC_STEP = 4;
export const ONBOARDING_COMPLETE_STEP = 5;
export const ONBOARDING_STEP_COUNT = 5;

export const ONBOARDING_STEP_LABELS = [
  "Welcome",
  "Languages",
  "Goals",
  "Topics",
  "Diagnostic",
] as const;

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
  const step = completed
    ? ONBOARDING_COMPLETE_STEP
    : Math.min(Math.max(0, input.onboardingStep), ONBOARDING_DIAGNOSTIC_STEP);

  return {
    status: completed ? "completed" : step > ONBOARDING_WELCOME_STEP ? "in_progress" : "not_started",
    step,
    stepCount: ONBOARDING_STEP_COUNT,
    completed,
    completedAt: input.onboardingCompletedAt,
  };
}
