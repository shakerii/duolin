ALTER TABLE "LearnerProfile" ADD CONSTRAINT "LearnerProfile_onboarding_step_nonnegative" CHECK ("onboardingStep" >= 0);
