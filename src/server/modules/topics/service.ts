import { slugify } from "@/lib/slug";
import { cursorPageArgs, type CursorPageInput } from "@/server/db/pagination";
import { getPrisma } from "@/server/db/client";
import { withTransaction } from "@/server/db/transaction";
import { DomainError } from "@/server/modules/errors";
import { ONBOARDING_DIAGNOSTIC_STEP } from "@/server/modules/users/onboarding";
import type { CreateCustomTopicInput, SaveUserTopicsInput } from "./schemas";

export async function listTopicCatalog(userId: string) {
  return getPrisma().topic.findMany({
    where: {
      OR: [{ isCustom: false }, { createdByUserId: userId }],
    },
    orderBy: [{ isCustom: "asc" }, { name: "asc" }],
    select: {
      id: true,
      slug: true,
      name: true,
      description: true,
      isCustom: true,
    },
  });
}

export async function listUserTopics(
  userId: string,
  input: CursorPageInput & { languageId?: string } = {},
) {
  const page = cursorPageArgs(input);
  const rows = await getPrisma().userTopicPreference.findMany({
    where: {
      userId,
      ...(input.languageId ? { languageId: input.languageId } : {}),
    },
    orderBy: [{ priority: "desc" }, { createdAt: "asc" }, { id: "asc" }],
    take: page.take + 1,
    ...(page.cursor ? { cursor: page.cursor, skip: page.skip } : {}),
    include: {
      topic: { select: { id: true, slug: true, name: true, description: true, isCustom: true } },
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

export async function saveUserTopics(userId: string, input: SaveUserTopicsInput) {
  const language = await getPrisma().language.findFirst({
    where: { id: input.languageId, isActive: true },
    select: { id: true },
  });
  if (!language) {
    throw new DomainError("VALIDATION", "Choose a valid target language for these topics.");
  }

  const uniqueTopics = [...new Map(input.topics.map((topic) => [topic.topicId, topic])).values()];
  if (uniqueTopics.length > 0) {
    const topics = await getPrisma().topic.findMany({
      where: {
        id: { in: uniqueTopics.map((topic) => topic.topicId) },
        OR: [{ isCustom: false }, { createdByUserId: userId }],
      },
      select: { id: true },
    });
    if (topics.length !== uniqueTopics.length) {
      throw new DomainError("VALIDATION", "One or more selected topics are not available.");
    }
  }

  return withTransaction(async (tx) => {
    await tx.userTopicPreference.deleteMany({
      where: {
        userId,
        languageId: input.languageId,
        topicId: { notIn: uniqueTopics.map((topic) => topic.topicId) },
      },
    });

    for (const topic of uniqueTopics) {
      await tx.userTopicPreference.upsert({
        where: {
          userId_topicId_languageId: {
            userId,
            topicId: topic.topicId,
            languageId: input.languageId,
          },
        },
        update: { priority: topic.priority },
        create: {
          userId,
          topicId: topic.topicId,
          languageId: input.languageId,
          priority: topic.priority,
        },
      });
    }

    const profile = await tx.learnerProfile.findUnique({
      where: { userId },
      select: { onboardingCompletedAt: true, onboardingStep: true },
    });
    if (profile && !profile.onboardingCompletedAt && profile.onboardingStep < ONBOARDING_DIAGNOSTIC_STEP) {
      await tx.learnerProfile.update({
        where: { userId },
        data: { onboardingStep: ONBOARDING_DIAGNOSTIC_STEP },
      });
    }

    return null;
  });

  return listUserTopics(userId, { languageId: input.languageId, take: 20 });
}

export async function createCustomTopic(userId: string, input: CreateCustomTopicInput) {
  const slug = `custom-${userId.slice(0, 8)}-${slugify(input.name)}-${Date.now().toString(36)}`;
  return getPrisma().topic.create({
    data: {
      slug,
      name: input.name,
      description: input.description,
      isCustom: true,
      createdByUserId: userId,
    },
    select: {
      id: true,
      slug: true,
      name: true,
      description: true,
      isCustom: true,
    },
  });
}
