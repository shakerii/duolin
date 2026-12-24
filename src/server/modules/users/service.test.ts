import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createPrismaClient } from "@/server/db/create-prisma-client";
import { seedReferenceData } from "@/server/modules/catalog/seed-reference-data";
import { completeOnboarding, ensureLearnerProfile, getOnboardingState } from "./service";

const databaseUrl = process.env.DATABASE_URL;
const describeIfDb = databaseUrl ? describe : describe.skip;

describeIfDb("users onboarding service", () => {
  const prisma = createPrismaClient(databaseUrl);
  const userId = `onboarding-test-${Date.now()}`;

  beforeAll(async () => {
    await seedReferenceData(prisma);
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { id: userId } });
    await prisma.$disconnect();
  });

  it("creates a profile, then persists onboarding completion", async () => {
    await prisma.user.create({
      data: {
        id: userId,
        name: "Onboarding User",
        email: `${userId}@example.com`,
        emailVerified: false,
      },
    });

    await ensureLearnerProfile(userId);
    const initial = await getOnboardingState(userId);
    expect(initial.completed).toBe(false);

    await expect(completeOnboarding(userId)).rejects.toMatchObject({
      code: "VALIDATION",
    });

    const english = await prisma.language.findUnique({ where: { code: "en" } });
    if (!english) {
      throw new Error("Seed English before running onboarding service tests.");
    }

    await prisma.learnerProfile.update({
      where: { userId },
      data: {
        nativeLanguageId: english.id,
        explanationLanguageId: english.id,
        interfaceLanguageId: english.id,
      },
    });
    await prisma.userLanguage.create({
      data: { userId, languageId: english.id, isPrimary: true },
    });
    const goal = await prisma.learningGoal.findUniqueOrThrow({ where: { slug: "general-english" } });
    await prisma.userLearningGoal.create({
      data: { userId, goalId: goal.id, languageId: english.id, priority: 1 },
    });
    await prisma.diagnosticSession.create({
      data: { userId, languageId: english.id, status: "COMPLETED", completedAt: new Date() },
    });

    const completed = await completeOnboarding(userId);
    expect(completed.completed).toBe(true);
    expect(completed.status).toBe("completed");

    const persisted = await prisma.learnerProfile.findUniqueOrThrow({ where: { userId } });
    expect(persisted.onboardingCompletedAt).not.toBeNull();
    expect(persisted.onboardingStep).toBe(5);

    const again = await completeOnboarding(userId);
    expect(again.completedAt?.toISOString()).toBe(persisted.onboardingCompletedAt?.toISOString());
  });
});
