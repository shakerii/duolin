import "dotenv/config";

import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createPrismaClient } from "@/server/db/create-prisma-client";
import { seedReferenceData } from "@/server/modules/catalog/seed-reference-data";
import { saveLanguagePreferences } from "@/server/modules/languages/service";
import { saveUserGoals } from "@/server/modules/goals/service";
import { startOrResumeDiagnostic, submitDiagnosticAnswer } from "./service";

const databaseUrl = process.env.DATABASE_URL;
const describeIfDb = databaseUrl ? describe : describe.skip;

describeIfDb("diagnostic assessment service", () => {
  const prisma = createPrismaClient(databaseUrl);
  const userId = `diagnostic-test-${Date.now()}`;

  beforeAll(async () => {
    await seedReferenceData(prisma);
    await prisma.user.create({
      data: {
        id: userId,
        name: "Diagnostic User",
        email: `${userId}@example.com`,
        emailVerified: false,
      },
    });
    await prisma.learnerProfile.create({ data: { userId } });

    const english = await prisma.language.findUniqueOrThrow({ where: { code: "en" } });
    const persian = await prisma.language.findUniqueOrThrow({ where: { code: "fa" } });
    await saveLanguagePreferences(userId, {
      nativeLanguageId: persian.id,
      explanationLanguageId: english.id,
      interfaceLanguageId: english.id,
      targetLanguageIds: [english.id],
      primaryTargetLanguageId: english.id,
    });
    const goal = await prisma.learningGoal.findUniqueOrThrow({ where: { slug: "general-english" } });
    await saveUserGoals(userId, { languageId: english.id, goalIds: [goal.id] });
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { id: userId } });
    await prisma.$disconnect();
  });

  it("resumes an incomplete diagnostic and stores diagnostic evidence separately from practice", async () => {
    const started = await startOrResumeDiagnostic(userId);
    expect(started.completed).toBe(false);
    expect(started.item).not.toBeNull();

    const firstItem = started.item!;
    const firstAnswer = firstItem.content.options?.[0]
      ? { optionId: firstItem.content.options[0].id }
      : { text: "I missed the meeting because I was ill and can talk tomorrow about the decision." };

    await submitDiagnosticAnswer(userId, {
      sessionId: firstItem.sessionId,
      attemptId: firstItem.attemptId,
      answer: firstAnswer,
    });

    const resumed = await startOrResumeDiagnostic(userId);
    expect(resumed.sessionId).toBe(started.sessionId);
    expect(resumed.item?.attemptId).not.toBe(firstItem.attemptId);

    let currentItem = resumed.item;
    let completed = resumed.completed;
    while (!completed && currentItem) {
      const answer = currentItem.content.options?.[0]
        ? { optionId: currentItem.content.options[0].id }
        : { text: "I would explain the problem, the action I took, and the result for the users involved." };
      const submitted = await submitDiagnosticAnswer(userId, {
        sessionId: currentItem.sessionId,
        attemptId: currentItem.attemptId,
        answer,
      });
      completed = submitted.completed;
      currentItem = submitted.item;
    }

    const diagnosticAttempts = await prisma.cardAttempt.findMany({
      where: { userId, kind: "DIAGNOSTIC" },
    });
    expect(diagnosticAttempts.length).toBe(8);
    expect(diagnosticAttempts.every((attempt) => attempt.diagnosticSessionId === started.sessionId)).toBe(true);

    const diagnosticEvidence = await prisma.skillEvidence.findMany({
      where: { userId, evidenceType: "DIAGNOSTIC_ATTEMPT" },
    });
    expect(diagnosticEvidence.length).toBeGreaterThan(0);
    expect(diagnosticEvidence.every((row) => row.attemptId !== null)).toBe(true);

    const card = await prisma.card.findFirstOrThrow({
      where: { tags: { has: "diagnostic" } },
    });
    const practiceAttempt = await prisma.cardAttempt.create({
      data: {
        userId,
        cardId: card.id,
        languageId: card.languageId,
        kind: "PRACTICE",
        status: "EVALUATED",
        cardContentVersion: card.contentVersion,
        rawAnswer: { text: "practice" },
        submittedAt: new Date(),
      },
    });

    const practiceEvidenceCount = await prisma.skillEvidence.count({
      where: { userId, attemptId: practiceAttempt.id },
    });
    expect(practiceEvidenceCount).toBe(0);

    const states = await prisma.learnerSkillState.findMany({ where: { userId } });
    expect(states.length).toBeGreaterThan(0);
    expect(states.some((state) => state.status !== "UNASSESSED")).toBe(true);

    const profile = await prisma.learnerProfile.findUniqueOrThrow({ where: { userId } });
    expect(profile.explanationLanguageId).not.toBe(profile.nativeLanguageId);
    expect(profile.onboardingCompletedAt).not.toBeNull();
  });
});
