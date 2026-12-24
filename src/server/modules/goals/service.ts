import { slugify } from "@/lib/slug";
import { cursorPageArgs, type CursorPageInput } from "@/server/db/pagination";
import { getPrisma } from "@/server/db/client";
import { withTransaction } from "@/server/db/transaction";
import { DomainError } from "@/server/modules/errors";
import { requirePrimaryTargetLanguage } from "@/server/modules/languages/service";
import { ONBOARDING_TOPICS_STEP } from "@/server/modules/users/onboarding";
import type { CreateCustomGoalInput, SaveUserGoalsInput } from "./schemas";

export async function listGoalCatalog(userId: string) {
  return getPrisma().learningGoal.findMany({
    where: {
      OR: [{ isCustom: false }, { createdByUserId: userId }],
    },
    orderBy: [{ isCustom: "asc" }, { category: "asc" }, { name: "asc" }],
    select: {
      id: true,
      slug: true,
      name: true,
      description: true,
      category: true,
      assessmentFramework: true,
    },
  });
}

export async function listUserGoals(
  userId: string,
  input: CursorPageInput & { languageId?: string } = {},
) {
  const page = cursorPageArgs(input);
  const rows = await getPrisma().userLearningGoal.findMany({
    where: {
      userId,
      ...(input.languageId ? { languageId: input.languageId } : {}),
    },
    orderBy: [{ priority: "desc" }, { createdAt: "asc" }, { id: "asc" }],
    take: page.take + 1,
    ...(page.cursor ? { cursor: page.cursor, skip: page.skip } : {}),
    include: {
      goal: {
        select: {
          id: true,
          slug: true,
          name: true,
          description: true,
          category: true,
          isCustom: true,
        },
      },
      language: { select: { id: true, code: true, name: true } },
    },
  });

  const hasMore = rows.length > page.take;
  const items = hasMore ? rows.slice(0, page.take) : rows;
  return {
    items,
    nextCursor: hasMore ? items[items.length - 1]?.id ?? null : null,
  };
}

export async function saveUserGoals(userId: string, input: SaveUserGoalsInput) {
  const language = await getPrisma().language.findFirst({
    where: { id: input.languageId, isActive: true },
    select: { id: true },
  });
  if (!language) {
    throw new DomainError("VALIDATION", "Choose a valid target language for these goals.");
  }

  const uniqueGoalIds = [...new Set(input.goalIds)];
  const goals = await getPrisma().learningGoal.findMany({
    where: {
      id: { in: uniqueGoalIds },
      OR: [{ isCustom: false }, { createdByUserId: userId }],
    },
    select: { id: true },
  });
  if (goals.length !== uniqueGoalIds.length) {
    throw new DomainError("VALIDATION", "One or more selected goals are not available.");
  }

  return withTransaction(async (tx) => {
    await tx.userLearningGoal.deleteMany({
      where: { userId, languageId: input.languageId, goalId: { notIn: uniqueGoalIds } },
    });

    for (const [index, goalId] of uniqueGoalIds.entries()) {
      await tx.userLearningGoal.upsert({
        where: {
          userId_goalId_languageId: { userId, goalId, languageId: input.languageId },
        },
        update: { priority: uniqueGoalIds.length - index },
        create: {
          userId,
          goalId,
          languageId: input.languageId,
          priority: uniqueGoalIds.length - index,
        },
      });
    }

    const profile = await tx.learnerProfile.findUnique({
      where: { userId },
      select: { onboardingCompletedAt: true, onboardingStep: true },
    });
    if (profile && !profile.onboardingCompletedAt && profile.onboardingStep < ONBOARDING_TOPICS_STEP) {
      await tx.learnerProfile.update({
        where: { userId },
        data: { onboardingStep: ONBOARDING_TOPICS_STEP },
      });
    }

    return null;
  });

  return listUserGoals(userId, { languageId: input.languageId, take: 20 });
}

export async function createCustomGoal(userId: string, input: CreateCustomGoalInput) {
  const slug = `custom-${userId.slice(0, 8)}-${slugify(input.name)}-${Date.now().toString(36)}`;
  return getPrisma().learningGoal.create({
    data: {
      slug,
      name: input.name,
      description: input.description,
      category: "CUSTOM",
      isCustom: true,
      createdByUserId: userId,
    },
    select: {
      id: true,
      slug: true,
      name: true,
      description: true,
      category: true,
      isCustom: true,
    },
  });
}

export async function requireOnboardingGoals(userId: string) {
  const primary = await requirePrimaryTargetLanguage(userId);
  const count = await getPrisma().userLearningGoal.count({
    where: { userId, languageId: primary.languageId },
  });
  if (count < 1) {
    throw new DomainError("VALIDATION", "Select at least one learning goal.");
  }
}
