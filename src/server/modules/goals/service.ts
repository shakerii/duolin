import type { Prisma } from "@/generated/prisma/client";
import { slugify } from "@/lib/slug";
import { cursorPageArgs, type CursorPageInput } from "@/server/db/pagination";
import { getPrisma } from "@/server/db/client";
import { withTransaction } from "@/server/db/transaction";
import { DomainError } from "@/server/modules/errors";
import { requirePrimaryTargetLanguage } from "@/server/modules/languages/service";
import { ONBOARDING_TOPICS_STEP } from "@/server/modules/users/onboarding";
import { defaultCustomRubrics } from "./frameworks";
import type {
  CreateCustomGoalInput,
  SaveCustomRubricInput,
  SaveUserGoalsInput,
  UpdateUserGoalInput,
} from "./schemas";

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
  const skillSlugs = [...new Set(input.skillSlugs ?? [])];
  const skills =
    skillSlugs.length === 0
      ? []
      : await getPrisma().skill.findMany({
          where: { slug: { in: skillSlugs } },
          select: { id: true, slug: true },
        });
  if (skills.length !== skillSlugs.length) {
    throw new DomainError("VALIDATION", "One or more custom-goal skills are not available.");
  }

  const rubrics = defaultCustomRubrics(input.rubric?.dimensions, input.rubric?.notes);

  return withTransaction(async (tx) => {
    const goal = await tx.learningGoal.create({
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

    for (const skill of skills) {
      await tx.goalSkill.create({
        data: { goalId: goal.id, skillId: skill.id, weight: 1 },
      });
    }

    await tx.goalFrameworkConfig.create({
      data: customFrameworkData({
        goalId: goal.id,
        goalSlug: goal.slug,
        userId,
        title: goal.name,
        description: goal.description,
        version: 1,
        skillSlugs: skills.map((skill) => skill.slug),
        rubrics,
      }),
    });

    return goal;
  });
}

export async function saveCustomRubric(userId: string, input: SaveCustomRubricInput) {
  const goal = await getPrisma().learningGoal.findFirst({
    where: { id: input.goalId, isCustom: true, createdByUserId: userId },
    include: {
      frameworkConfigs: { orderBy: { version: "desc" }, take: 1 },
      goalSkills: { include: { skill: { select: { slug: true } } } },
    },
  });
  if (!goal) {
    throw new DomainError("NOT_FOUND", "That custom goal is not available.");
  }

  const current = goal.frameworkConfigs[0];
  const nextVersion = (current?.version ?? 0) + 1;
  const rubrics = defaultCustomRubrics(input.rubric.dimensions, input.rubric.notes);

  return withTransaction(async (tx) => {
    if (current) {
      await tx.goalFrameworkConfig.update({
        where: { id: current.id },
        data: { status: "SUPERSEDED" },
      });
    }

    return tx.goalFrameworkConfig.create({
      data: customFrameworkData({
        goalId: goal.id,
        goalSlug: goal.slug,
        userId,
        title: goal.name,
        description: goal.description,
        version: nextVersion,
        skillSlugs: goal.goalSkills.map((link) => link.skill.slug),
        rubrics,
      }),
      select: { id: true, slug: true, version: true, status: true },
    });
  });
}

export async function updateUserGoal(userId: string, input: UpdateUserGoalInput) {
  const existing = await getPrisma().userLearningGoal.findFirst({
    where: { id: input.userGoalId, userId },
    select: { id: true },
  });
  if (!existing) {
    throw new DomainError("NOT_FOUND", "That learning goal is not available.");
  }

  return getPrisma().userLearningGoal.update({
    where: { id: existing.id },
    data: {
      ...(input.targetDate !== undefined
        ? { targetDate: input.targetDate ? new Date(input.targetDate) : null }
        : {}),
      ...(input.notes !== undefined ? { notes: input.notes } : {}),
    },
    select: { id: true, targetDate: true, notes: true },
  });
}

function customFrameworkData(input: {
  goalId: string;
  goalSlug: string;
  userId: string;
  title: string;
  description: string;
  version: number;
  skillSlugs: string[];
  rubrics: ReturnType<typeof defaultCustomRubrics>;
}): Prisma.GoalFrameworkConfigUncheckedCreateInput {
  return {
    goalId: input.goalId,
    createdByUserId: input.userId,
    frameworkKey: "custom",
    version: input.version,
    slug: `${input.goalSlug}.v${input.version}`,
    title: input.title,
    sourceNotes: input.description,
    sections: [
      {
        slug: "practice",
        name: "Custom goal practice",
        skillSlugs: input.skillSlugs,
        taskFormats: ["multiple choice", "fill in the blank", "short answer"],
        timeLimitMinutes: null,
        notes: input.description,
      },
    ] as Prisma.InputJsonValue,
    skillSlugs: input.skillSlugs as Prisma.InputJsonValue,
    objectiveSlugs: [] as Prisma.InputJsonValue,
    activityTypes: ["MULTIPLE_CHOICE", "FILL_IN_THE_BLANK", "SHORT_ANSWER"] as Prisma.InputJsonValue,
    timeConstraints: {
      suggestedSessionMinutes: 15,
      examTimingNotes: null,
    } as Prisma.InputJsonValue,
    rubrics: input.rubrics as unknown as Prisma.InputJsonValue,
    status: "ACTIVE",
  };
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
