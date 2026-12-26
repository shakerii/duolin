import "dotenv/config";

import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createPrismaClient } from "@/server/db/create-prisma-client";
import { seedReferenceData } from "@/server/modules/catalog/seed-reference-data";
import { saveUserGoals } from "@/server/modules/goals/service";
import { saveLanguagePreferences } from "@/server/modules/languages/service";
import { MockLLMProvider } from "@/server/ai/providers/mock-provider";
import { startOrResumePractice, submitPracticeAnswer } from "@/server/modules/learning/service";
import { getLearnerDashboard } from "./dashboard";
import { getTodayRecommendation } from "./service";

const databaseUrl = process.env.DATABASE_URL;
const describeIfDb = databaseUrl ? describe : describe.skip;

describeIfDb("learning recommendation service", () => {
  const prisma = createPrismaClient(databaseUrl);
  const userId = `recommend-test-${Date.now()}`;
  let englishId = "";
  let writingSkillId = "";

  beforeAll(async () => {
    await seedReferenceData(prisma);
    await prisma.user.create({
      data: {
        id: userId,
        name: "Recommend User",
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

    const general = await prisma.learningGoal.findUniqueOrThrow({ where: { slug: "general-english" } });
    await saveUserGoals(userId, { languageId: englishId, goalIds: [general.id] });

    const writing = await prisma.skill.findUniqueOrThrow({ where: { slug: "writing" } });
    writingSkillId = writing.id;
    await prisma.learnerSkillState.create({
      data: {
        userId,
        languageId: englishId,
        skillId: writingSkillId,
        estimatedAbility: 42,
        confidence: 0.4,
        evidenceCount: 4,
        status: "LEARNING",
        trend: "IMPROVING",
      },
    });
    await prisma.weaknessHypothesis.create({
      data: {
        userId,
        languageId: englishId,
        skillId: writingSkillId,
        status: "CONFIRMED",
        confidence: 0.82,
        summary: "Writing attempts show repeated task-achievement gaps.",
        detectorVersion: "weakness-detect.v1",
        negativeCount: 3,
        positiveCount: 1,
      },
    });
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { id: userId } });
    await prisma.$disconnect();
  });

  it("persists an explainable recommendation without calling an LLM", async () => {
    const usageBefore = await prisma.aIUsage.count({ where: { userId } });
    const recommendation = await getTodayRecommendation(userId, { languageId: englishId }, { prisma });

    expect(recommendation.rankingVersion).toBe("recommend.v2");
    expect(recommendation.reason.length).toBeGreaterThan(10);
    expect(recommendation.card).not.toBeNull();
    expect(recommendation.skill?.id).toBe(writingSkillId);
    expect(recommendation.reasonCode).toBe("WEAKNESS");

    const stored = await prisma.learningRecommendation.findUniqueOrThrow({
      where: { id: recommendation.id },
    });
    expect(stored.reason).toBe(recommendation.reason);
    expect(stored.cardId).toBe(recommendation.card?.id);
    expect(stored.status).toBe("ACTIVE");

    const usageAfter = await prisma.aIUsage.count({ where: { userId } });
    expect(usageAfter).toBe(usageBefore);
  });

  it("starts Learn from the ranked card and still allows a manual Explore choice", async () => {
    await prisma.cardAttempt.updateMany({
      where: { userId, kind: "PRACTICE", status: { in: ["STARTED", "SUBMITTED"] } },
      data: { status: "ABANDONED" },
    });

    const ranked = await getTodayRecommendation(userId, { languageId: englishId }, { prisma });
    const started = await startOrResumePractice(userId, { languageId: englishId }, { prisma });
    expect(started.item?.card.id).toBe(ranked.card?.id);
    expect(started.recommendation?.reason).toBe(ranked.reason);

    await prisma.cardAttempt.updateMany({
      where: { userId, kind: "PRACTICE", status: { in: ["STARTED", "SUBMITTED"] } },
      data: { status: "ABANDONED" },
    });

    const manualCard = await prisma.card.findFirstOrThrow({
      where: {
        languageId: englishId,
        cardType: "MULTIPLE_CHOICE",
        tags: { has: "practice" },
      },
    });
    const manual = await startOrResumePractice(
      userId,
      { languageId: englishId, cardId: manualCard.id },
      { prisma },
    );
    expect(manual.item?.card.id).toBe(manualCard.id);
    expect(manual.recommendation?.source).toBe("MANUAL");
    expect(manual.recommendation?.reason).toContain("Explore");
  });

  it("builds a dashboard snapshot with recommendation, weaknesses, and goals", async () => {
    const dashboard = await getLearnerDashboard(userId, { languageId: englishId }, { prisma });
    expect(dashboard.recommendation.card).not.toBeNull();
    expect(dashboard.weaknesses.some((item) => item.skill.id === writingSkillId)).toBe(true);
    expect(dashboard.improvingSkills.some((item) => item.skillId === writingSkillId)).toBe(true);
    expect(dashboard.goals.some((goal) => goal.name === "General English")).toBe(true);
    expect(dashboard.dueReviews.count).toBe(0);
  });

  it("consumes the recommendation after the ranked card is evaluated", async () => {
    await prisma.cardAttempt.updateMany({
      where: { userId, kind: "PRACTICE", status: { in: ["STARTED", "SUBMITTED"] } },
      data: { status: "ABANDONED" },
    });
    await prisma.learningRecommendation.updateMany({
      where: { userId, languageId: englishId, status: "ACTIVE" },
      data: { status: "SUPERSEDED" },
    });

    const ranked = await getTodayRecommendation(userId, { languageId: englishId }, { prisma });
    const started = await startOrResumePractice(userId, { languageId: englishId }, { prisma });
    const card = await prisma.card.findUniqueOrThrow({ where: { id: started.item!.card.id } });

    const answer =
      card.cardType === "FILL_IN_THE_BLANK"
        ? { blanks: [{ id: "blank1", value: "sent" }] }
        : card.cardType === "SHORT_ANSWER"
          ? { text: "The payment check failed, so I will rerun it and update the client tomorrow." }
          : { optionId: "a" };

    await submitPracticeAnswer(
      userId,
      { attemptId: started.item!.attemptId, answer },
      { prisma, provider: new MockLLMProvider() },
    );

    const stored = await prisma.learningRecommendation.findUniqueOrThrow({ where: { id: ranked.id } });
    expect(stored.status).toBe("CONSUMED");
  });
});
