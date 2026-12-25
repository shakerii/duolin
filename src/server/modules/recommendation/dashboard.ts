import type { PrismaClient } from "@/generated/prisma/client";
import { getPrisma } from "@/server/db/client";
import { listUserGoals } from "@/server/modules/goals/service";
import { listLearnerSkillStates } from "@/server/modules/skills/service";
import { listWeaknesses } from "@/server/modules/weaknesses/service";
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
    listDueReviews(prisma, userId, language.id),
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

async function listDueReviews(prisma: PrismaClient, userId: string, languageId: string) {
  const where = {
    userId,
    status: "ACTIVE" as const,
    nextReviewAt: { lte: new Date() },
    card: { languageId },
  };
  const [count, rows] = await Promise.all([
    prisma.reviewSchedule.count({ where }),
    prisma.reviewSchedule.findMany({
      where,
      orderBy: { nextReviewAt: "asc" },
      take: 3,
      include: {
        card: {
          select: {
            id: true,
            cardType: true,
            difficulty: true,
            instructions: true,
          },
        },
      },
    }),
  ]);

  return {
    count,
    items: rows.map((row) => ({
      cardId: row.cardId,
      nextReviewAt: row.nextReviewAt,
      cardType: row.card.cardType,
      difficulty: row.card.difficulty,
      instructions: row.card.instructions,
    })),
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
    const average =
      estimates.length === 0 ? null : estimates.reduce((sum, value) => sum + value, 0) / estimates.length;

    return {
      id: item.id,
      name: item.goal.name,
      category: item.goal.category,
      estimatedAbility: average,
      assessedSkillCount: estimates.length,
      linkedSkillCount: skillIdsForGoal.length,
    };
  });
}
