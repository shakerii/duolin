import "dotenv/config";

import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { MockLLMProvider } from "@/server/ai/providers/mock-provider";
import { createPrismaClient } from "@/server/db/create-prisma-client";
import { seedReferenceData } from "@/server/modules/catalog/seed-reference-data";
import { saveLanguagePreferences } from "@/server/modules/languages/service";
import { requestPracticeHint, startOrResumePractice, submitPracticeAnswer } from "./service";

const databaseUrl = process.env.DATABASE_URL;
const describeIfDb = databaseUrl ? describe : describe.skip;

describeIfDb("practice learning service", () => {
  const prisma = createPrismaClient(databaseUrl);
  const userId = `practice-test-${Date.now()}`;
  let englishId = "";

  beforeAll(async () => {
    await seedReferenceData(prisma);
    await prisma.user.create({
      data: {
        id: userId,
        name: "Practice User",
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

  it("does not create two open practice attempts for concurrent starts", async () => {
    await prisma.cardAttempt.updateMany({
      where: { userId, kind: "PRACTICE", status: { in: ["STARTED", "SUBMITTED"] } },
      data: { status: "ABANDONED" },
    });

    const [first, second] = await Promise.all([
      startOrResumePractice(userId, { languageId: englishId }, { prisma }),
      startOrResumePractice(userId, { languageId: englishId }, { prisma }),
    ]);

    expect(first.item?.attemptId).toBe(second.item?.attemptId);
    const openCount = await prisma.cardAttempt.count({
      where: { userId, kind: "PRACTICE", status: { in: ["STARTED", "SUBMITTED"] } },
    });
    expect(openCount).toBe(1);
  });

  it("starts a practice card without leaking the expected answer", async () => {
    const started = await startOrResumePractice(userId, { languageId: englishId }, { prisma });
    expect(started.empty).toBe(false);
    expect(started.item).not.toBeNull();
    expect(JSON.stringify(started.item)).not.toContain("correctOptionId");
    expect(JSON.stringify(started.item)).not.toContain("acceptedAnswers");
    expect(started.item?.card.content).not.toHaveProperty("sampleAnswer");
    expect(started.item?.card.skills.length).toBeGreaterThan(0);
  });

  it("evaluates a closed card, stores the raw answer, and writes practice evidence", async () => {
    const card = await prisma.card.findFirstOrThrow({
      where: { languageId: englishId, cardType: "MULTIPLE_CHOICE", tags: { has: "practice" } },
    });
    await prisma.cardAttempt.updateMany({
      where: { userId, kind: "PRACTICE", status: { in: ["STARTED", "SUBMITTED"] } },
      data: { status: "ABANDONED" },
    });
    const started = await startOrResumePractice(
      userId,
      { languageId: englishId, cardId: card.id },
      { prisma },
    );
    expect(started.item).not.toBeNull();

    await requestPracticeHint(userId, started.item!.attemptId, { prisma });

    const submitted = await submitPracticeAnswer(
      userId,
      { attemptId: started.item!.attemptId, answer: { optionId: "a" } },
      { prisma, provider: new MockLLMProvider() },
    );

    expect(submitted.evaluation?.overallScore).toBe(1);
    expect(submitted.evaluation?.learnerFeedback).toBeTruthy();

    const attempt = await prisma.cardAttempt.findUniqueOrThrow({
      where: { id: started.item!.attemptId },
      include: { evaluations: true },
    });
    expect(attempt.status).toBe("EVALUATED");
    expect(attempt.rawAnswer).toEqual({ optionId: "a" });
    expect(attempt.hintUsed).toBe(true);
    expect(attempt.evaluations).toHaveLength(1);
    expect(attempt.evaluations[0]?.rubricVersion).toBe("practice-mc.v1");
    expect(attempt.attemptScore).toBe(1);

    const evidence = await prisma.skillEvidence.findMany({
      where: { userId, attemptId: attempt.id, evidenceType: "PRACTICE_ATTEMPT" },
    });
    expect(evidence.length).toBeGreaterThan(0);

    const state = await prisma.learnerSkillState.findFirst({
      where: { userId, languageId: englishId },
    });
    expect(state).not.toBeNull();
    expect(attempt.attemptScore).not.toBe(state?.estimatedAbility);

    const schedule = await prisma.reviewSchedule.findUnique({
      where: { userId_cardId: { userId, cardId: card.id } },
    });
    expect(schedule?.algorithmVersion).toBe("srs.v1");
    expect(schedule?.lastHintUsed).toBe(true);
    expect(schedule?.lastRecallQuality).toBe("ASSISTED");
  });

  it("evaluates a short-answer card through the mock LLM path", async () => {
    const card = await prisma.card.findFirstOrThrow({
      where: { languageId: englishId, cardType: "SHORT_ANSWER", tags: { has: "practice" } },
    });

    const open = await prisma.cardAttempt.findFirst({
      where: { userId, kind: "PRACTICE", status: { in: ["STARTED", "SUBMITTED"] } },
    });
    if (open) {
      await prisma.cardAttempt.update({
        where: { id: open.id },
        data: { status: "ABANDONED" },
      });
    }

    const started = await startOrResumePractice(
      userId,
      { languageId: englishId, cardId: card.id },
      { prisma },
    );

    const submitted = await submitPracticeAnswer(
      userId,
      {
        attemptId: started.item!.attemptId,
        answer: { text: "The payment check failed, so I will rerun it and update the client tomorrow." },
      },
      { prisma, provider: new MockLLMProvider() },
    );

    expect(submitted.evaluation?.evaluatorKind).toBe("LLM");
    const evaluation = await prisma.evaluation.findFirstOrThrow({
      where: { attemptId: started.item!.attemptId },
    });
    expect(evaluation.promptVersion).toBe("evaluation.short-answer.v1");
    expect(evaluation.model).toBeTruthy();
    expect(evaluation.provider).toBe("mock");

    const usage = await prisma.aIUsage.findFirst({
      where: { userId, operation: "answer-evaluation", validationPassed: true },
    });
    expect(usage).not.toBeNull();
  });
});
