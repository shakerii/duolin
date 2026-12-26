import type { PrismaClient } from "@/generated/prisma/client";
import { getPrisma } from "@/server/db/client";
import { listActiveGoalFrameworks } from "@/server/modules/goals/frameworks";
import { mapAbilityToUnofficialEstimate, skillAverage } from "@/server/modules/goals/scoring";
import { listUserGoals } from "@/server/modules/goals/service";
import { listLearnerSkillStates } from "@/server/modules/skills/service";
import { listWeaknesses } from "@/server/modules/weaknesses/service";
import { listDueReviews } from "@/server/modules/reviews/service";
import { getTodayRecommendation, resolveRecommendationLanguage, type RecommendationDeps } from "./service";

export async function getLearnerDashboard(
  userId: string,
  input: { languageId?: string } = {},
  deps: RecommendationDeps = {},
) {
  const prisma = deps.prisma ?? getPrisma();
  const language = await resolveRecommendationLanguage(userId, input.languageId, prisma);
  const [recommendation, weaknesses, skillStates, dueReviews, recentActivity, goals] = await Promise.all([
    getTodayRecommendation(userId, { languageId: language.id }, { prisma }),
    listWeaknesses(userId, { languageId: language.id, take: 3 }),
    listLearnerSkillStates(userId, { languageId: language.id, take: 50 }),
    listDueReviews(userId, { languageId: language.id, take: 3 }, { prisma }),
    listRecentActivity(prisma, userId, language.id),
    summarizeGoalProgress(prisma, userId, language.id),
  ]);

  const improvingSkills = skillStates.items
    .filter((item) => item.trend === "IMPROVING")
    .slice(0, 3)
    .map((item) => ({
      skillId: item.skillId,
      name: item.skill.name,
      estimatedAbility: item.estimatedAbility,
      confidence: item.confidence,
      status: item.status,
    }));

  return {
    language: { id: language.id, name: language.name, code: language.code },
    recommendation,
    weaknesses: weaknesses.items,
    improvingSkills,
    dueReviews,
    recentActivity,
    goals,
  };
}

async function listRecentActivity(prisma: PrismaClient, userId: string, languageId: string) {
  const rows = await prisma.cardAttempt.findMany({
    where: { userId, languageId, status: "EVALUATED" },
    orderBy: { submittedAt: "desc" },
    take: 5,
    include: {
      card: {
        select: {
          id: true,
          cardType: true,
          instructions: true,
          cardSkills: { include: { skill: { select: { name: true } } } },
        },
      },
    },
  });

  return rows.map((row) => ({
    attemptId: row.id,
    kind: row.kind,
    attemptScore: row.attemptScore,
    submittedAt: row.submittedAt,
    cardType: row.card.cardType,
    instructions: row.card.instructions,
    skills: row.card.cardSkills.map((link) => link.skill.name),
  }));
}

async function summarizeGoalProgress(prisma: PrismaClient, userId: string, languageId: string) {
  const goals = await listUserGoals(userId, { languageId, take: 8 });
  const frameworks = await listActiveGoalFrameworks(userId, languageId, prisma);
  const frameworkByGoal = new Map(frameworks.map((framework) => [framework.goalId, framework]));
  const goalIds = goals.items.map((item) => item.goalId);
  const links =
    goalIds.length === 0
      ? []
      : await prisma.goalSkill.findMany({
          where: { goalId: { in: goalIds } },
          select: { goalId: true, skillId: true },
        });
  const skillIds = [...new Set(links.map((link) => link.skillId))];
  const states =
    skillIds.length === 0
      ? []
      : await prisma.learnerSkillState.findMany({
          where: { userId, languageId, skillId: { in: skillIds } },
          select: { skillId: true, estimatedAbility: true, status: true },
        });
  const stateBySkill = new Map(states.map((state) => [state.skillId, state]));

  return goals.items.map((item) => {
    const skillIdsForGoal = links.filter((link) => link.goalId === item.goalId).map((link) => link.skillId);
    const estimates = skillIdsForGoal
      .map((skillId) => stateBySkill.get(skillId)?.estimatedAbility)
      .filter((value): value is number => typeof value === "number");
    const average = skillAverage(estimates);
    const mapping = frameworkByGoal.get(item.goalId)?.unofficialScoreMapping ?? null;
    const unofficialEstimate =
      average != null && mapping ? mapAbilityToUnofficialEstimate(mapping, average) : null;

    return {
      id: item.id,
      name: item.goal.name,
      category: item.goal.category,
      estimatedAbility: average,
      assessedSkillCount: estimates.length,
      linkedSkillCount: skillIdsForGoal.length,
      unofficialEstimate,
      unofficialDisclaimer: unofficialEstimate?.disclaimer ?? null,
    };
  });
}
