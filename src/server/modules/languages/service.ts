import { getPrisma } from "@/server/db/client";
import { withTransaction } from "@/server/db/transaction";
import { DomainError } from "@/server/modules/errors";
import { ONBOARDING_GOALS_STEP } from "@/server/modules/users/onboarding";
import { ensureLearnerProfile } from "@/server/modules/users/service";
import type { LanguagePreferenceInput } from "./schemas";

export async function listActiveLanguages() {
  return getPrisma().language.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
    select: {
      id: true,
      code: true,
      name: true,
      nativeName: true,
      direction: true,
    },
  });
}

export async function getLanguagePreferences(userId: string) {
  await ensureLearnerProfile(userId);
  const prisma = getPrisma();
  const [profile, targetLanguages] = await Promise.all([
    prisma.learnerProfile.findUniqueOrThrow({
      where: { userId },
      select: {
        nativeLanguageId: true,
        explanationLanguageId: true,
        interfaceLanguageId: true,
        preferredDialect: true,
      },
    }),
    prisma.userLanguage.findMany({
      where: { userId },
      orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
      select: {
        languageId: true,
        dialect: true,
        isPrimary: true,
        language: { select: { id: true, code: true, name: true, nativeName: true } },
      },
    }),
  ]);

  return {
    ...profile,
    targetLanguages,
    primaryTargetLanguageId: targetLanguages.find((item) => item.isPrimary)?.languageId ?? null,
  };
}

export async function saveLanguagePreferences(userId: string, input: LanguagePreferenceInput) {
  if (!input.targetLanguageIds.includes(input.primaryTargetLanguageId)) {
    throw new DomainError("VALIDATION", "The primary target language must be one of the selected target languages.");
  }

  const uniqueTargets = [...new Set(input.targetLanguageIds)];
  const languageIds = [
    input.nativeLanguageId,
    input.explanationLanguageId,
    input.interfaceLanguageId,
    ...uniqueTargets,
  ];

  const languages = await getPrisma().language.findMany({
    where: { id: { in: languageIds }, isActive: true },
    select: { id: true },
  });
  if (languages.length !== new Set(languageIds).size) {
    throw new DomainError("VALIDATION", "One or more selected languages are not available.");
  }

  await ensureLearnerProfile(userId);

  return withTransaction(async (tx) => {
    await tx.learnerProfile.update({
      where: { userId },
      data: {
        nativeLanguageId: input.nativeLanguageId,
        explanationLanguageId: input.explanationLanguageId,
        interfaceLanguageId: input.interfaceLanguageId,
        preferredDialect: input.preferredDialect?.trim() || null,
      },
    });

    await tx.userLanguage.deleteMany({
      where: { userId, languageId: { notIn: uniqueTargets } },
    });

    for (const languageId of uniqueTargets) {
      await tx.userLanguage.upsert({
        where: { userId_languageId: { userId, languageId } },
        update: {
          isPrimary: languageId === input.primaryTargetLanguageId,
          dialect: languageId === input.primaryTargetLanguageId ? input.preferredDialect?.trim() || null : null,
        },
        create: {
          userId,
          languageId,
          isPrimary: languageId === input.primaryTargetLanguageId,
          dialect: languageId === input.primaryTargetLanguageId ? input.preferredDialect?.trim() || null : null,
        },
      });
    }

    const profile = await tx.learnerProfile.findUniqueOrThrow({
      where: { userId },
      select: { onboardingCompletedAt: true, onboardingStep: true },
    });

    if (!profile.onboardingCompletedAt && profile.onboardingStep < ONBOARDING_GOALS_STEP) {
      await tx.learnerProfile.update({
        where: { userId },
        data: { onboardingStep: ONBOARDING_GOALS_STEP },
      });
    }

    return null;
  });

  return getLanguagePreferences(userId);
}

export async function requirePrimaryTargetLanguage(userId: string) {
  const primary = await getPrisma().userLanguage.findFirst({
    where: { userId, isPrimary: true },
    include: { language: true },
  });

  if (!primary) {
    throw new DomainError("VALIDATION", "Choose a primary target language first.");
  }

  return primary;
}
