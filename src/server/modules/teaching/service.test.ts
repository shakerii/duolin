import "dotenv/config";

import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { MockLLMProvider } from "@/server/ai/providers/mock-provider";
import { createPrismaClient } from "@/server/db/create-prisma-client";
import { seedReferenceData } from "@/server/modules/catalog/seed-reference-data";
import { saveLanguagePreferences } from "@/server/modules/languages/service";
import { startOrResumePractice, submitPracticeAnswer } from "@/server/modules/learning/service";
import { requestTeachingExplanation, submitTeachingPractice } from "./service";

const databaseUrl = process.env.DATABASE_URL;
const describeIfDb = databaseUrl ? describe : describe.skip;

describeIfDb("teaching service", () => {
  const prisma = createPrismaClient(databaseUrl);
  const userId = `teaching-test-${Date.now()}`;
  let englishId = "";
  let persianId = "";

  beforeAll(async () => {
    await seedReferenceData(prisma);
    await prisma.user.create({
      data: {
        id: userId,
        name: "Teaching User",
        email: `${userId}@example.com`,
        emailVerified: false,
      },
    });
    await prisma.learnerProfile.create({ data: { userId } });

    const english = await prisma.language.findUniqueOrThrow({ where: { code: "en" } });
    const persian = await prisma.language.findUniqueOrThrow({ where: { code: "fa" } });
    englishId = english.id;
    persianId = persian.id;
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

  async function submitWrongPractice() {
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
    const submitted = await submitPracticeAnswer(
      userId,
      { attemptId: started.item!.attemptId, answer: { optionId: "b" } },
      { prisma, provider: new MockLLMProvider() },
    );
    return { attemptId: started.item!.attemptId, submitted };
  }

  it("teaches after evaluation without changing the stored score", async () => {
    const { attemptId, submitted } = await submitWrongPractice();
    const before = await prisma.evaluation.findFirstOrThrow({ where: { attemptId } });

    const teaching = await requestTeachingExplanation(
      userId,
      { attemptId, mode: "SIMPLE" },
      { prisma, provider: new MockLLMProvider() },
    );

    expect(teaching.explanation?.title).toContain("English");
    expect(teaching.explanationLanguage.code).toBe("en");
    expect(teaching.mistakeType).toBe("RECOGNITION_ERROR");
    expect(teaching.strategy).toBe("CONTRAST");
    expect(teaching.practice).not.toHaveProperty("expectedAnswer");
    expect(teaching.practice).not.toHaveProperty("acceptedAnswers");

    const after = await prisma.evaluation.findFirstOrThrow({ where: { attemptId } });
    expect(after.overallScore).toBe(before.overallScore);
    expect(after.learnerFeedback).toBe(before.learnerFeedback);
    expect(submitted.evaluation?.overallScore).toBe(before.overallScore);

    const session = await prisma.teachingSession.findFirstOrThrow({
      where: { userId, attemptId },
      include: { explanations: true, practiceCheck: true },
    });
    expect(session.openedAt).not.toBeNull();
    expect(session.explanations[0]?.promptVersion).toBe("teaching.explain.v1");
    expect(session.practiceCheck?.expectedAnswer).toBeTruthy();

    const usage = await prisma.aIUsage.findFirst({
      where: { userId, operation: "teaching-explanation", validationPassed: true },
    });
    expect(usage).not.toBeNull();
  });

  it("uses the original language on request and records concept understanding", async () => {
    const { attemptId } = await submitWrongPractice();
    await requestTeachingExplanation(
      userId,
      { attemptId, mode: "SIMPLE" },
      { prisma, provider: new MockLLMProvider() },
    );

    const original = await requestTeachingExplanation(
      userId,
      { attemptId, mode: "ORIGINAL_LANGUAGE" },
      { prisma, provider: new MockLLMProvider() },
    );
    expect(original.explanationLanguage.id).toBe(persianId);
    expect(original.explanation?.title).toContain("Persian");

    const detailed = await requestTeachingExplanation(
      userId,
      { attemptId, mode: "DETAILED" },
      { prisma, provider: new MockLLMProvider() },
    );
    expect(detailed.explanation?.detailedExplanation).toBeTruthy();

    const practiced = await submitTeachingPractice(
      userId,
      { attemptId, answer: "The migration ran longer than planned." },
      { prisma },
    );
    expect(practiced.understanding).toBe("UNDERSTOOD");
    expect(practiced.practice?.submitted).toBe(true);

    const evidence = await prisma.skillEvidence.findFirst({
      where: { userId, attemptId, evidenceType: "TEACHING_CHECK" },
    });
    expect(evidence).not.toBeNull();
    expect(evidence?.hintUsed).toBe(true);

    const evaluation = await prisma.evaluation.findFirstOrThrow({ where: { attemptId } });
    expect(evaluation.overallScore).toBe(0);
  });

  it("rejects invalid teaching output and does not persist a usable explanation", async () => {
    const { attemptId } = await submitWrongPractice();
    await expect(
      requestTeachingExplanation(
        userId,
        { attemptId, mode: "SIMPLE" },
        {
          prisma,
          provider: new MockLLMProvider({
            fixtures: {
              "teaching.explain.v1": { title: "Too short" },
            },
          }),
        },
      ),
    ).rejects.toThrow(/unavailable/i);

    const session = await prisma.teachingSession.findFirst({
      where: { userId, attemptId },
      include: { explanations: true },
    });
    expect(session?.explanations ?? []).toHaveLength(0);
  });
});
