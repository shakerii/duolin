import "dotenv/config";

import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { MockLLMProvider } from "@/server/ai/providers/mock-provider";
import { createPrismaClient } from "@/server/db/create-prisma-client";
import { seedReferenceData } from "@/server/modules/catalog/seed-reference-data";
import { saveLanguagePreferences } from "@/server/modules/languages/service";
import { startOrResumePractice, submitPracticeAnswer } from "@/server/modules/learning/service";
import { getGoalsDashboard } from "./dashboard";
import { createCustomGoal, saveCustomRubric, saveUserGoals, updateUserGoal } from "./service";

const databaseUrl = process.env.DATABASE_URL;
const describeIfDb = databaseUrl ? describe : describe.skip;

describeIfDb("goals and exam frameworks", () => {
  const prisma = createPrismaClient(databaseUrl);
  const userId = `goals-test-${Date.now()}`;
  let englishId = "";

  beforeAll(async () => {
    await seedReferenceData(prisma);
    await prisma.user.create({
      data: {
        id: userId,
        name: "Goals User",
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
    await prisma.learningGoal.deleteMany({ where: { createdByUserId: userId } });
    await prisma.user.deleteMany({ where: { id: userId } });
    await prisma.$disconnect();
  });

  it("stores a versioned custom rubric and unofficial exam dashboard estimates", async () => {
    const ielts = await prisma.learningGoal.findUniqueOrThrow({ where: { slug: "ielts-academic" } });
    const software = await prisma.learningGoal.findUniqueOrThrow({
      where: { slug: "software-engineering-communication" },
    });
    const custom = await createCustomGoal(userId, {
      name: "Clinic handover English",
      description: "Explain patient handovers clearly.",
      rubric: {
        dimensions: ["clarity", "task-achievement"],
        notes: "Score handover clarity for this custom goal.",
      },
    });
    await saveUserGoals(userId, {
      languageId: englishId,
      goalIds: [ielts.id, software.id, custom.id],
    });

    const updated = await saveCustomRubric(userId, {
      goalId: custom.id,
      rubric: {
        dimensions: ["clarity", "register"],
        notes: "Score whether the handover uses an appropriate register.",
      },
    });
    expect(updated.version).toBe(2);

    const configs = await prisma.goalFrameworkConfig.findMany({
      where: { goalId: custom.id },
      orderBy: { version: "asc" },
    });
    expect(configs).toHaveLength(2);
    expect(configs[0]?.status).toBe("SUPERSEDED");
    expect(configs[1]?.status).toBe("ACTIVE");

    const writing = await prisma.skill.findUniqueOrThrow({ where: { slug: "writing" } });
    await prisma.learnerSkillState.upsert({
      where: {
        userId_languageId_skillId: { userId, languageId: englishId, skillId: writing.id },
      },
      update: { estimatedAbility: 70, confidence: 0.5, evidenceCount: 4, status: "DEVELOPING" },
      create: {
        userId,
        languageId: englishId,
        skillId: writing.id,
        estimatedAbility: 70,
        confidence: 0.5,
        evidenceCount: 4,
        status: "DEVELOPING",
      },
    });

    const dashboard = await getGoalsDashboard(userId, { languageId: englishId }, prisma);
    const ieltsGoal = dashboard.goals.find((goal) => goal.name === "IELTS Academic");
    const customGoal = dashboard.goals.find((goal) => goal.goalId === custom.id);

    expect(dashboard.combinedGoalNote).toContain("IELTS Academic");
    expect(ieltsGoal?.unofficialEstimate?.kind).toBe("ielts-band");
    expect(ieltsGoal?.unofficialDisclaimer.toLowerCase()).toContain("unofficial");
    expect(ieltsGoal?.framework?.version).toBe(1);
    expect(customGoal?.framework?.version).toBe(2);
    expect(customGoal?.framework?.customDimensions).toEqual(["clarity", "register"]);

    if (!ieltsGoal) {
      throw new Error("IELTS Academic was not on the goals dashboard.");
    }
    await updateUserGoal(userId, {
      userGoalId: ieltsGoal.userGoalId,
      targetDate: "2027-06-01",
    });
    const datedDashboard = await getGoalsDashboard(userId, { languageId: englishId }, prisma);
    expect(datedDashboard.goals.find((goal) => goal.name === "IELTS Academic")?.targetDate).toBe(
      "2027-06-01",
    );
  });

  it("stores the exam rubric version on a matching short-answer evaluation", async () => {
    await prisma.cardAttempt.updateMany({
      where: { userId, kind: "PRACTICE", status: { in: ["STARTED", "SUBMITTED"] } },
      data: { status: "ABANDONED" },
    });

    const card = await prisma.card.findFirstOrThrow({
      where: {
        languageId: englishId,
        cardType: "SHORT_ANSWER",
        tags: { has: "practice" },
        cardSkills: { some: { skill: { slug: { in: ["writing", "speaking", "reading"] } } } },
      },
    });

    const started = await startOrResumePractice(
      userId,
      { languageId: englishId, cardId: card.id },
      { prisma },
    );
    const submitted = await submitPracticeAnswer(
      userId,
      {
        attemptId: started.item!.attemptId,
        answer: {
          text: "The payment check failed, so I will rerun it and update the client tomorrow.",
        },
      },
      { prisma, provider: new MockLLMProvider() },
    );

    expect(submitted.evaluation?.unofficialExamScore).toBe(true);
    expect(submitted.evaluation?.rubricVersion.startsWith("ielts-academic.v1")).toBe(true);

    const evaluation = await prisma.evaluation.findFirstOrThrow({
      where: { attemptId: started.item!.attemptId },
    });
    expect(evaluation.goalFrameworkConfigId).toBeTruthy();
    expect(evaluation.unofficialExamScore).toBe(true);
  });
});
