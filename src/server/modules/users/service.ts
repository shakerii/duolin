import { getPrisma } from "@/server/db/client";
import { withTransaction } from "@/server/db/transaction";
import {
  deriveOnboardingState,
  ONBOARDING_COMPLETE_STEP,
  type OnboardingState,
} from "./onboarding";

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
};

export async function ensureLearnerProfile(userId: string): Promise<void> {
  const prisma = getPrisma();
  await prisma.learnerProfile.upsert({
    where: { userId },
    create: { userId },
    update: {},
  });
}

export async function getCurrentUser(userId: string): Promise<CurrentUser | null> {
  const user = await getPrisma().user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true },
  });
  return user;
}

export async function getOnboardingState(userId: string): Promise<OnboardingState> {
  await ensureLearnerProfile(userId);
  const profile = await getPrisma().learnerProfile.findUniqueOrThrow({
    where: { userId },
    select: { onboardingStep: true, onboardingCompletedAt: true },
  });
  return deriveOnboardingState(profile);
}

export async function completeOnboarding(userId: string): Promise<OnboardingState> {
  return withTransaction(async (tx) => {
    await tx.learnerProfile.upsert({
      where: { userId },
      create: {
        userId,
        onboardingStep: ONBOARDING_COMPLETE_STEP,
        onboardingCompletedAt: new Date(),
      },
      update: {},
    });

    const profile = await tx.learnerProfile.findUniqueOrThrow({
      where: { userId },
      select: { onboardingStep: true, onboardingCompletedAt: true },
    });

    if (profile.onboardingCompletedAt) {
      return deriveOnboardingState(profile);
    }

    const updated = await tx.learnerProfile.update({
      where: { userId },
      data: {
        onboardingStep: ONBOARDING_COMPLETE_STEP,
        onboardingCompletedAt: new Date(),
      },
      select: { onboardingStep: true, onboardingCompletedAt: true },
    });

    return deriveOnboardingState(updated);
  });
}
