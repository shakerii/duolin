import { getPrisma } from "@/server/db/client";
import { withTransaction } from "@/server/db/transaction";
import { DomainError } from "@/server/modules/errors";
import {
  deriveOnboardingState,
  ONBOARDING_COMPLETE_STEP,
  ONBOARDING_LANGUAGES_STEP,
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

export async function advanceWelcomeStep(userId: string): Promise<OnboardingState> {
  await ensureLearnerProfile(userId);
  const profile = await getPrisma().learnerProfile.findUniqueOrThrow({
    where: { userId },
    select: { onboardingStep: true, onboardingCompletedAt: true },
  });

  if (profile.onboardingCompletedAt) {
    return deriveOnboardingState(profile);
  }

  if (profile.onboardingStep < ONBOARDING_LANGUAGES_STEP) {
    const updated = await getPrisma().learnerProfile.update({
      where: { userId },
      data: { onboardingStep: ONBOARDING_LANGUAGES_STEP },
      select: { onboardingStep: true, onboardingCompletedAt: true },
    });
    return deriveOnboardingState(updated);
  }

  return deriveOnboardingState(profile);
}

export async function completeOnboarding(userId: string): Promise<OnboardingState> {
  await ensureLearnerProfile(userId);

  return withTransaction(async (tx) => {
    const profile = await tx.learnerProfile.findUniqueOrThrow({
      where: { userId },
      select: {
        onboardingStep: true,
        onboardingCompletedAt: true,
        nativeLanguageId: true,
        explanationLanguageId: true,
        interfaceLanguageId: true,
      },
    });

    if (profile.onboardingCompletedAt) {
      return deriveOnboardingState(profile);
    }

    if (!profile.nativeLanguageId || !profile.explanationLanguageId || !profile.interfaceLanguageId) {
      throw new DomainError("VALIDATION", "Set native, explanation, and interface languages first.");
    }

    const primary = await tx.userLanguage.findFirst({
      where: { userId, isPrimary: true },
      select: { languageId: true },
    });
    if (!primary) {
      throw new DomainError("VALIDATION", "Choose a primary target language first.");
    }

    const goalCount = await tx.userLearningGoal.count({
      where: { userId, languageId: primary.languageId },
    });
    if (goalCount < 1) {
      throw new DomainError("VALIDATION", "Select at least one learning goal.");
    }

    const diagnostic = await tx.diagnosticSession.findFirst({
      where: { userId, languageId: primary.languageId, status: "COMPLETED" },
      select: { id: true },
    });
    if (!diagnostic) {
      throw new DomainError("VALIDATION", "Finish the diagnostic before completing onboarding.");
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

export async function getLearnerProfileSummary(userId: string) {
  await ensureLearnerProfile(userId);
  const prisma = getPrisma();
  const [profile, targets, goals, diagnostic] = await Promise.all([
    prisma.learnerProfile.findUniqueOrThrow({
      where: { userId },
      include: {
        nativeLanguage: { select: { id: true, name: true, code: true } },
        explanationLanguage: { select: { id: true, name: true, code: true } },
        interfaceLanguage: { select: { id: true, name: true, code: true } },
      },
    }),
    prisma.userLanguage.findMany({
      where: { userId },
      include: { language: { select: { id: true, name: true, code: true } } },
      orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
    }),
    prisma.userLearningGoal.count({ where: { userId } }),
    prisma.diagnosticSession.findFirst({
      where: { userId, status: "COMPLETED" },
      orderBy: { completedAt: "desc" },
      select: { id: true, languageId: true, completedAt: true },
    }),
  ]);

  return {
    nativeLanguage: profile.nativeLanguage,
    explanationLanguage: profile.explanationLanguage,
    interfaceLanguage: profile.interfaceLanguage,
    preferredDialect: profile.preferredDialect,
    targetLanguages: targets.map((item) => ({
      id: item.language.id,
      name: item.language.name,
      code: item.language.code,
      isPrimary: item.isPrimary,
    })),
    goalCount: goals,
    diagnosticCompleted: Boolean(diagnostic),
    profileComplete: Boolean(
      profile.nativeLanguageId &&
        profile.explanationLanguageId &&
        profile.interfaceLanguageId &&
        targets.some((item) => item.isPrimary) &&
        goals > 0 &&
        diagnostic,
    ),
  };
}
