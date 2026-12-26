import type { PrismaClient } from "@/generated/prisma/client";
import { getPrisma } from "@/server/db/client";
import { requireLearnerLanguage } from "@/server/modules/content/access";
import { requirePrimaryTargetLanguage } from "@/server/modules/languages/service";
import { listActiveGoalFrameworks } from "./frameworks";
import { mapAbilityToUnofficialEstimate, skillAverage } from "./scoring";

export async function getGoalsDashboard(
  userId: string,
  input: { languageId?: string } = {},
  prisma: PrismaClient = getPrisma(),
) {
  const language = input.languageId
    ? await requireLearnerLanguage(prisma, userId, input.languageId)
    : (await requirePrimaryTargetLanguage(userId)).language;

  const [userGoals, frameworks, weaknesses] = await Promise.all([
    prisma.userLearningGoal.findMany({
      where: { userId, languageId: language.id },
      orderBy: [{ priority: "desc" }, { createdAt: "asc" }],
      include: {
        goal: {
          select: {
            id: true,
            slug: true,
            name: true,
            description: true,
            category: true,
            isCustom: true,
            goalSkills: { include: { skill: { select: { id: true, slug: true, name: true } } } },
          },
        },
      },
    }),
    listActiveGoalFrameworks(userId, language.id, prisma),
    prisma.weaknessHypothesis.findMany({
      where: {
        userId,
        languageId: language.id,
        status: { in: ["SUSPECTED", "CONFIRMED", "IMPROVING", "REASSESSMENT_REQUIRED"] },
      },
      include: { skill: { select: { id: true, name: true, slug: true } } },
      take: 20,
    }),
  ]);

  const frameworkByGoal = new Map(frameworks.map((framework) => [framework.goalId, framework]));
  const skillIds = [...new Set(userGoals.flatMap((row) => row.goal.goalSkills.map((link) => link.skill.id)))];
  const [skillStates, recentAttempts] = await Promise.all([
    skillIds.length === 0
      ? Promise.resolve([])
      : prisma.learnerSkillState.findMany({
          where: { userId, languageId: language.id, skillId: { in: skillIds } },
          select: { skillId: true, estimatedAbility: true, confidence: true, status: true },
        }),
    prisma.cardAttempt.findMany({
      where: { userId, languageId: language.id, status: "EVALUATED" },
      orderBy: { submittedAt: "desc" },
      take: 40,
      include: {
        card: {
          select: {
            id: true,
            instructions: true,
            cardType: true,
            cardSkills: { select: { skillId: true } },
            cardGoals: { select: { goalId: true } },
          },
        },
        evaluations: {
          orderBy: { version: "desc" },
          take: 1,
          select: { unofficialExamScore: true, rubricVersion: true },
        },
      },
    }),
  ]);
  const stateBySkill = new Map(skillStates.map((state) => [state.skillId, state]));

  const goals = [];
  for (const row of userGoals) {
    const framework = frameworkByGoal.get(row.goal.id) ?? null;
    const linkedSkills = row.goal.goalSkills.map((link) => {
      const state = stateBySkill.get(link.skill.id);
      return {
        skillId: link.skill.id,
        slug: link.skill.slug,
        name: link.skill.name,
        estimatedAbility: state?.estimatedAbility ?? null,
        confidence: state?.confidence ?? null,
        status: state?.status ?? "UNASSESSED",
      };
    });
    const estimates = linkedSkills
      .map((skill) => skill.estimatedAbility)
      .filter((value): value is number => typeof value === "number");
    const average = skillAverage(estimates);
    const unofficialEstimate =
      average != null && framework?.unofficialScoreMapping
        ? mapAbilityToUnofficialEstimate(framework.unofficialScoreMapping, average)
        : null;

    const goalSkillIds = new Set(row.goal.goalSkills.map((link) => link.skill.id));
    const goalAttempts = recentAttempts
      .filter(
        (attempt) =>
          attempt.card.cardGoals.some((link) => link.goalId === row.goal.id) ||
          attempt.card.cardSkills.some((link) => goalSkillIds.has(link.skillId)),
      )
      .slice(0, 5);

    const relatedWeaknesses = weaknesses
      .filter((weakness) => linkedSkills.some((skill) => skill.skillId === weakness.skill.id))
      .slice(0, 3)
      .map((weakness) => ({
        id: weakness.id,
        skillName: weakness.skill.name,
        status: weakness.status,
        summary: weakness.summary,
      }));

    goals.push({
      userGoalId: row.id,
      goalId: row.goal.id,
      name: row.goal.name,
      description: row.goal.description,
      category: row.goal.category,
      isCustom: row.goal.isCustom,
      priority: row.priority,
      targetDate: toDateInputValue(row.targetDate),
      notes: row.notes,
      framework: framework
        ? {
            slug: framework.slug,
            version: framework.version,
            title: framework.title,
            sourceNotes: framework.sourceNotes,
            sections: framework.sections,
            activityTypes: framework.activityTypes,
            timeConstraints: framework.timeConstraints,
            rubricNotes: framework.rubrics.SHORT_ANSWER.notes,
            customDimensions: framework.isCustom ? framework.rubrics.SHORT_ANSWER.dimensions : null,
          }
        : null,
      skills: linkedSkills,
      assessedSkillCount: estimates.length,
      linkedSkillCount: linkedSkills.length,
      estimatedAbility: average,
      unofficialEstimate,
      unofficialDisclaimer:
        unofficialEstimate?.disclaimer ??
        (row.goal.category === "EXAM"
          ? "Exam figures here are unofficial practice estimates, not official exam scores."
          : "Skill figures here are working estimates, not proven proficiency."),
      weaknesses: relatedWeaknesses,
      recentAttempts: goalAttempts.map((attempt) => ({
        attemptId: attempt.id,
        cardId: attempt.card.id,
        instructions: attempt.card.instructions,
        cardType: attempt.card.cardType,
        attemptScore: attempt.attemptScore,
        submittedAt: attempt.submittedAt,
        unofficialExamScore: attempt.evaluations[0]?.unofficialExamScore ?? false,
        rubricVersion: attempt.evaluations[0]?.rubricVersion ?? null,
      })),
    });
  }

  const combinedGoalNote =
    goals.length > 1
      ? `Active goals can be combined in one practice scenario, for example ${goals
          .slice(0, 2)
          .map((goal) => goal.name)
          .join(" + ")}.`
      : null;

  return {
    language: { id: language.id, name: language.name, code: language.code },
    combinedGoalNote,
    goals,
  };
}

function toDateInputValue(value: Date | null): string | null {
  if (!value) {
    return null;
  }
  return value.toISOString().slice(0, 10);
}
