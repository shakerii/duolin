import "dotenv/config";

import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { MockLLMProvider } from "@/server/ai/providers/mock-provider";
import { createPrismaClient } from "@/server/db/create-prisma-client";
import { seedReferenceData } from "@/server/modules/catalog/seed-reference-data";
import { saveLanguagePreferences } from "@/server/modules/languages/service";
import { processContentGenerationJob, requestGeneration } from "./generation";
import { searchLibraryCards } from "./library";

const databaseUrl = process.env.DATABASE_URL;
const describeIfDb = databaseUrl ? describe : describe.skip;

describeIfDb("card generation and library", () => {
  const prisma = createPrismaClient(databaseUrl);
  const userId = `content-test-${Date.now()}`;
  let englishId = "";
  let grammarSkillId = "";

  beforeAll(async () => {
    await seedReferenceData(prisma);
    await prisma.user.create({
      data: {
        id: userId,
        name: "Content User",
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
    grammarSkillId = (await prisma.skill.findUniqueOrThrow({ where: { slug: "grammar.tenses" } })).id;
  });

  afterAll(async () => {
    const jobs = await prisma.contentGenerationJob.findMany({
      where: { requestedByUserId: userId },
      select: { resultCardId: true, request: true },
    });
    const cardIds = jobs.flatMap((job) => {
      const request = job.request as { resultCardIds?: string[] };
      return [...(request.resultCardIds ?? []), job.resultCardId].filter(
        (id): id is string => Boolean(id),
      );
    });
    if (cardIds.length > 0) {
      await prisma.card.deleteMany({
        where: { id: { in: cardIds }, generationSource: "GENERATED" },
      });
    }
    await prisma.contentGenerationJob.deleteMany({ where: { requestedByUserId: userId } });
    await prisma.aIUsage.deleteMany({ where: { userId } });
    await prisma.user.deleteMany({ where: { id: userId } });
    await prisma.$disconnect();
  });

  it("searches approved cards by language, type, skill, and difficulty", async () => {
    const reading = await prisma.skill.findUniqueOrThrow({ where: { slug: "reading" } });
    const page = await searchLibraryCards(prisma, userId, {
      languageId: englishId,
      cardType: "READING",
      skillId: reading.id,
      difficultyMin: 0,
      difficultyMax: 5,
      take: 10,
    });

    expect(page.items.length).toBeGreaterThan(0);
    expect(page.items.every((card) => card.cardType === "READING")).toBe(true);
    expect(page.items.every((card) => card.difficulty <= 5)).toBe(true);
    expect(page.items.every((card) => card.status === "APPROVED")).toBe(true);
  });

  it("rejects invalid AI output and does not publish a usable card", async () => {
    const before = await prisma.card.count({
      where: { languageId: englishId, cardType: "MULTIPLE_CHOICE", generationSource: "GENERATED" },
    });

    const job = await requestGeneration(
      userId,
      {
        languageId: englishId,
        cardType: "MULTIPLE_CHOICE",
        skillId: grammarSkillId,
        difficulty: 4,
        batchSize: 1,
      },
      { prisma },
    );

    const invalidProvider = new MockLLMProvider({
      fixtures: {
        "card-generation.multiple-choice.v1": { prompt: "not a card" },
      },
    });

    await processContentGenerationJob(job.id, { prisma, provider: invalidProvider });

    const failed = await prisma.contentGenerationJob.findUniqueOrThrow({ where: { id: job.id } });
    expect(failed.status).toBe("FAILED");
    expect(failed.resultCardId).toBeNull();

    const after = await prisma.card.count({
      where: { languageId: englishId, cardType: "MULTIPLE_CHOICE", generationSource: "GENERATED" },
    });
    expect(after).toBe(before);
  });

  it("publishes a validated generated card and does not publish an exact duplicate", async () => {
    const firstJob = await requestGeneration(
      userId,
      {
        languageId: englishId,
        cardType: "SHORT_ANSWER",
        skillId: grammarSkillId,
        difficulty: 5,
        batchSize: 1,
      },
      { prisma },
    );

    await processContentGenerationJob(firstJob.id, { prisma, provider: new MockLLMProvider() });
    const first = await prisma.contentGenerationJob.findUniqueOrThrow({ where: { id: firstJob.id } });
    expect(first.status).toBe("SUCCEEDED");
    expect(first.resultCardId).toBeTruthy();

    const published = await prisma.card.findUniqueOrThrow({ where: { id: first.resultCardId! } });
    expect(published.status).toBe("APPROVED");
    expect(published.generationSource).toBe("GENERATED");
    expect(published.difficulty).toBe(5);

    const usage = await prisma.aIUsage.findFirst({
      where: { userId, operation: "card-generation", validationPassed: true },
    });
    expect(usage?.promptVersion).toBe("card-generation.short-answer.v1");

    const secondJob = await requestGeneration(
      userId,
      {
        languageId: englishId,
        cardType: "SHORT_ANSWER",
        skillId: grammarSkillId,
        difficulty: 5,
        batchSize: 1,
      },
      { prisma },
    );
    await processContentGenerationJob(secondJob.id, { prisma, provider: new MockLLMProvider() });
    const second = await prisma.contentGenerationJob.findUniqueOrThrow({ where: { id: secondJob.id } });
    expect(second.status).toBe("SUCCEEDED");
    expect(second.resultCardId).toBe(first.resultCardId);

    const generatedCount = await prisma.card.count({
      where: {
        languageId: englishId,
        cardType: "SHORT_ANSWER",
        generationSource: "GENERATED",
        contentHash: published.contentHash,
      },
    });
    expect(generatedCount).toBe(1);
  });

  it("does not publish a semantic duplicate", async () => {
    const sharedEmbedding = Array.from({ length: 1536 }, (_, index) => (index === 0 ? 1 : 0));
    const firstProvider = new MockLLMProvider({
      embeddingFor: () => sharedEmbedding,
    });
    const firstJob = await requestGeneration(
      userId,
      {
        languageId: englishId,
        cardType: "FILL_IN_THE_BLANK",
        skillId: grammarSkillId,
        difficulty: 3,
        batchSize: 1,
      },
      { prisma },
    );
    await processContentGenerationJob(firstJob.id, { prisma, provider: firstProvider });
    const first = await prisma.contentGenerationJob.findUniqueOrThrow({ where: { id: firstJob.id } });
    expect(first.status).toBe("SUCCEEDED");

    const secondProvider = new MockLLMProvider({
      embeddingFor: () => sharedEmbedding,
      fixtures: {
        "card-generation.fill-in-the-blank.v1": {
          scenario: "A different workplace sentence.",
          context: "Another missing verb.",
          register: "neutral",
          instructions: "Fill in the blank with the correct form.",
          difficulty: 3,
          explanation: "Past simple fits the time marker.",
          tags: ["generated", "semantic-dup"],
          content: {
            prompt: "Complete the second sentence.",
            textWithBlanks: "Last week the manager {{blank1}} the budget.",
            blanks: [{ id: "blank1" }],
          },
          expectedAnswer: {
            blanks: [{ id: "blank1", acceptedAnswers: ["approved"] }],
          },
          rubric: { dimensions: ["grammar"], notes: "Past simple." },
        },
      },
    });

    const secondJob = await requestGeneration(
      userId,
      {
        languageId: englishId,
        cardType: "FILL_IN_THE_BLANK",
        skillId: grammarSkillId,
        difficulty: 3,
        batchSize: 1,
      },
      { prisma },
    );
    await processContentGenerationJob(secondJob.id, { prisma, provider: secondProvider });
    const second = await prisma.contentGenerationJob.findUniqueOrThrow({ where: { id: secondJob.id } });
    expect(second.status).toBe("SUCCEEDED");
    expect(second.resultCardId).toBe(first.resultCardId);

    const semanticDupCards = await prisma.card.count({
      where: {
        languageId: englishId,
        cardType: "FILL_IN_THE_BLANK",
        generationSource: "GENERATED",
        tags: { has: "semantic-dup" },
      },
    });
    expect(semanticDupCards).toBe(0);
  });
});
