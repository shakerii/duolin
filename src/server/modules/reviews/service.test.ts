import "dotenv/config";

import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { MockLLMProvider } from "@/server/ai/providers/mock-provider";
import { createPrismaClient } from "@/server/db/create-prisma-client";
import { seedReferenceData } from "@/server/modules/catalog/seed-reference-data";
import { saveLanguagePreferences } from "@/server/modules/languages/service";
import { startOrResumePractice, submitPracticeAnswer } from "@/server/modules/learning/service";
import { listDueReviews, setReviewSuspended } from "./service";

const databaseUrl = process.env.DATABASE_URL;
const describeIfDb = databaseUrl ? describe : describe.skip;

describeIfDb("review scheduling service", () => {
  const prisma = createPrismaClient(databaseUrl);
  const userId = `review-test-${Date.now()}`;
  let englishId = "";
  let cardId = "";

  beforeAll(async () => {
    await seedReferenceData(prisma);
    await prisma.user.create({
      data: {
        id: userId,
        name: "Review User",
        email: `${userId}@example.com`,
        emailVerified: false,
      },
    });
    await prisma.learnerProfile.create({ data: { userId } });

    const english = await prisma.language.findUniqueOrThrow({ where: { code: "en" } });
    const persian = await prisma.language.findUniqueOrThrow({ where: { code: "fa" } });
    englishId = english.id;
    await saveLanguagePreferences(userId, {
      nativeLanguageId: persian.id,
      explanationLanguageId: english.id,
      interfaceLanguageId: english.id,
      targetLanguageIds: [english.id],
      primaryTargetLanguageId: english.id,
    });
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { id: userId } });
    await prisma.$disconnect();
  });

  it("stores a versioned schedule after practice and keeps it off the card row", async () => {
    const card = await prisma.card.findFirstOrThrow({
      where: { languageId: englishId, cardType: "MULTIPLE_CHOICE", tags: { has: "practice" } },
    });
    cardId = card.id;
    const started = await startOrResumePractice(userId, { languageId: englishId, cardId }, { prisma });
    const submitted = await submitPracticeAnswer(
      userId,
      { attemptId: started.item!.attemptId, answer: { optionId: "a" } },
      { prisma, provider: new MockLLMProvider() },
    );

    expect(submitted.review?.algorithmVersion).toBe("srs.v1");
    expect(submitted.review?.recallQuality).toBe("HIGH_CONFIDENCE");
    const schedule = await prisma.reviewSchedule.findUniqueOrThrow({
      where: { userId_cardId: { userId, cardId } },
    });
    expect(schedule.algorithmVersion).toBe("srs.v1");
    expect(schedule.reviewCount).toBe(1);
    expect(schedule.nextReviewAt.getTime()).toBeGreaterThan(Date.now());

    const state = await prisma.userCardState.findUniqueOrThrow({
      where: { userId_cardId: { userId, cardId } },
    });
    expect(state.exposureCount).toBe(1);
    expect(state.lastScore).toBe(1);
  });

  it("hides a suspended card from due reviews", async () => {
    await prisma.reviewSchedule.update({
      where: { userId_cardId: { userId, cardId } },
      data: { nextReviewAt: new Date(Date.now() - 60_000), status: "ACTIVE" },
    });
    const dueBefore = await listDueReviews(userId, { languageId: englishId }, { prisma });
    expect(dueBefore.items.some((item) => item.cardId === cardId)).toBe(true);

    await setReviewSuspended(userId, cardId, true, { prisma });
    const dueAfter = await listDueReviews(userId, { languageId: englishId }, { prisma });
    expect(dueAfter.items.some((item) => item.cardId === cardId)).toBe(false);
  });
});
