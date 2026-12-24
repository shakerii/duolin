import { afterAll, describe, expect, it } from "vitest";
import { createPrismaClient } from "@/server/db/create-prisma-client";
import { completeOnboarding, ensureLearnerProfile, getOnboardingState } from "./service";

const databaseUrl = process.env.DATABASE_URL;
const describeIfDb = databaseUrl ? describe : describe.skip;

describeIfDb("users onboarding service", () => {
  const prisma = createPrismaClient(databaseUrl);
  const userId = `onboarding-test-${Date.now()}`;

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

    const completed = await completeOnboarding(userId);
    expect(completed.completed).toBe(true);
    expect(completed.status).toBe("completed");

    const persisted = await prisma.learnerProfile.findUniqueOrThrow({ where: { userId } });
    expect(persisted.onboardingCompletedAt).not.toBeNull();
    expect(persisted.onboardingStep).toBe(1);

    const again = await completeOnboarding(userId);
    expect(again.completedAt?.toISOString()).toBe(persisted.onboardingCompletedAt?.toISOString());
  });
});
