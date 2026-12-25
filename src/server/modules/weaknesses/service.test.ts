import "dotenv/config";

import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { MockLLMProvider } from "@/server/ai/providers/mock-provider";
import { createPrismaClient } from "@/server/db/create-prisma-client";
import { seedReferenceData } from "@/server/modules/catalog/seed-reference-data";
import { saveLanguagePreferences } from "@/server/modules/languages/service";
import { startOrResumePractice, submitPracticeAnswer } from "@/server/modules/learning/service";
import { interpretWeakness } from "./interpret";
import { getWeaknessExplanation, listWeaknesses } from "./service";

const databaseUrl = process.env.DATABASE_URL;
const describeIfDb = databaseUrl ? describe : describe.skip;

describeIfDb("weakness intelligence service", () => {
  const prisma = createPrismaClient(databaseUrl);
  const userId = `weakness-test-${Date.now()}`;
  let englishId = "";
  let readingSkillId = "";

  beforeAll(async () => {
    await seedReferenceData(prisma);
    await prisma.user.create({
      data: {
        id: userId,
        name: "Weakness User",
        email: `${userId}@example.com`,
        emailVerified: false,
      },
    });
    await prisma.learnerProfile.create({ data: { userId } });

    const english = await prisma.language.findUniqueOrThrow({ where: { code: "en" } });
    const persian = await prisma.language.findUniqueOrThrow({ where: { code: "fa" } });
    englishId = english.id;
    const reading = await prisma.skill.findUniqueOrThrow({ where: { slug: "reading" } });
    readingSkillId = reading.id;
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

  async function submitWrongReadingAttempt() {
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
    return submitPracticeAnswer(
      userId,
      { attemptId: started.item!.attemptId, answer: { optionId: "b" } },
      { prisma, provider: new MockLLMProvider() },
    );
  }

  it("does not confirm a weakness from one isolated practice mistake", async () => {
    await submitWrongReadingAttempt();
    const hypotheses = await prisma.weaknessHypothesis.findMany({
      where: { userId, languageId: englishId, skillId: readingSkillId },
    });
    expect(hypotheses.every((row) => row.status !== "CONFIRMED")).toBe(true);
  });

  it("creates a hypothesis from repeated mistakes and never overwrites historical evidence", async () => {
    const before = await prisma.skillEvidence.findMany({
      where: { userId, languageId: englishId, skillId: readingSkillId },
      orderBy: { createdAt: "asc" },
    });

    await submitWrongReadingAttempt();
    await submitWrongReadingAttempt();

    const after = await prisma.skillEvidence.findMany({
      where: { userId, languageId: englishId, skillId: readingSkillId },
      orderBy: { createdAt: "asc" },
    });
    expect(after.length).toBeGreaterThan(before.length);
    for (const row of before) {
      const same = after.find((candidate) => candidate.id === row.id);
      expect(same?.observedBehavior).toBe(row.observedBehavior);
      expect(same?.createdAt.toISOString()).toBe(row.createdAt.toISOString());
      expect(same?.polarity).toBe(row.polarity);
    }

    const evidence = after[after.length - 1];
    expect(evidence?.evidenceType).toBe("PRACTICE_ATTEMPT");
    expect(evidence?.modality).toBe("RECOGNITION");
    expect(evidence?.hintUsed).toBe(false);
    expect(evidence?.score).toBe(0);
    expect(evidence?.difficulty).toBeGreaterThanOrEqual(0);

    const listed = await listWeaknesses(userId, { languageId: englishId, take: 20 });
    const readingHypothesis = listed.items.find((item) => item.skill.id === readingSkillId);
    expect(readingHypothesis).toBeTruthy();
    expect(["SUSPECTED", "CONFIRMED"]).toContain(readingHypothesis?.status);

    const explanation = await getWeaknessExplanation(userId, {
      hypothesisId: readingHypothesis!.id,
      take: 20,
    });
    expect(explanation.why.length).toBeGreaterThan(0);
    expect(explanation.supportingAttempts.length).toBeGreaterThan(0);
    expect(explanation.supportingAttempts[0]?.attempt?.id).toBeTruthy();

    const interpreted = await interpretWeakness(userId, readingHypothesis!.id, {
      prisma,
      provider: new MockLLMProvider(),
    });
    expect(interpreted.mutatedState).toBe(false);
    expect(interpreted.status).toBe(readingHypothesis?.status);
    const stored = await prisma.weaknessHypothesis.findUniqueOrThrow({
      where: { id: readingHypothesis!.id },
    });
    expect(stored.status).toBe(readingHypothesis?.status);
    expect(stored.confidence).toBe(readingHypothesis?.confidence);
  });
});
