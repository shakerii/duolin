import type { CardType, Prisma, PrismaClient } from "@/generated/prisma/client";
import { cursorPageArgs } from "@/server/db/pagination";
import { DomainError } from "@/server/modules/errors";
import type { LibrarySearchInput } from "./schemas";

const cardListInclude = {
  language: { select: { id: true, code: true, name: true } },
  cardSkills: { include: { skill: { select: { id: true, slug: true, name: true } } } },
  cardTopics: { include: { topic: { select: { id: true, slug: true, name: true } } } },
  cardObjectives: {
    include: { objective: { select: { id: true, slug: true, title: true } } },
  },
  cardGoals: { include: { goal: { select: { id: true, slug: true, name: true } } } },
} satisfies Prisma.CardInclude;

export type LibraryCard = ReturnType<typeof toLibraryCard>;

function toLibraryCard(
  card: Prisma.CardGetPayload<{ include: typeof cardListInclude }>,
) {
  const content = card.content as { prompt?: string };
  return {
    id: card.id,
    language: card.language,
    cardType: card.cardType,
    difficulty: card.difficulty,
    status: card.status,
    visibility: card.visibility,
    scenario: card.scenario,
    context: card.context,
    register: card.register,
    instructions: card.instructions,
    prompt: typeof content?.prompt === "string" ? content.prompt : card.instructions,
    explanation: card.explanation,
    tags: card.tags,
    contentVersion: card.contentVersion,
    generationSource: card.generationSource,
    skills: card.cardSkills.map((row) => row.skill),
    topics: card.cardTopics.map((row) => row.topic),
    objectives: card.cardObjectives.map((row) => row.objective),
    goals: card.cardGoals.map((row) => row.goal),
  };
}

function accessibleApprovedWhere(userId: string): Prisma.CardWhereInput {
  return {
    status: "APPROVED",
    OR: [{ visibility: "SHARED" }, { visibility: "PRIVATE", ownerUserId: userId }],
  };
}

export async function searchLibraryCards(
  prisma: PrismaClient,
  userId: string,
  input: LibrarySearchInput,
) {
  if (
    input.difficultyMin !== undefined &&
    input.difficultyMax !== undefined &&
    input.difficultyMin > input.difficultyMax
  ) {
    throw new DomainError("VALIDATION", "difficultyMin cannot exceed difficultyMax.");
  }

  const page = cursorPageArgs(input);
  const filters: Prisma.CardWhereInput[] = [
    accessibleApprovedWhere(userId),
    { languageId: input.languageId },
  ];

  if (input.cardType) {
    filters.push({ cardType: input.cardType });
  }
  if (input.skillId) {
    filters.push({ cardSkills: { some: { skillId: input.skillId } } });
  }
  if (input.topicId) {
    filters.push({ cardTopics: { some: { topicId: input.topicId } } });
  }
  if (input.difficultyMin !== undefined || input.difficultyMax !== undefined) {
    filters.push({
      difficulty: {
        ...(input.difficultyMin !== undefined ? { gte: input.difficultyMin } : {}),
        ...(input.difficultyMax !== undefined ? { lte: input.difficultyMax } : {}),
      },
    });
  }
  if (input.query) {
    filters.push({
      OR: [
        { instructions: { contains: input.query, mode: "insensitive" } },
        { scenario: { contains: input.query, mode: "insensitive" } },
        { context: { contains: input.query, mode: "insensitive" } },
        { tags: { has: input.query } },
      ],
    });
  }

  const where: Prisma.CardWhereInput = { AND: filters };

  const rows = await prisma.card.findMany({
    where,
    include: cardListInclude,
    orderBy: [{ difficulty: "asc" }, { id: "asc" }],
    take: page.take + 1,
    ...(page.cursor ? { cursor: page.cursor, skip: page.skip } : {}),
  });

  const hasMore = rows.length > page.take;
  const items = hasMore ? rows.slice(0, page.take) : rows;
  return {
    items: items.map(toLibraryCard),
    nextCursor: hasMore ? (items[items.length - 1]?.id ?? null) : null,
  };
}

export async function getLibraryCard(prisma: PrismaClient, userId: string, cardId: string) {
  const card = await prisma.card.findFirst({
    where: { id: cardId, ...accessibleApprovedWhere(userId) },
    include: cardListInclude,
  });

  if (!card) {
    throw new DomainError("NOT_FOUND", "Card not found.");
  }

  return {
    ...toLibraryCard(card),
    content: card.content,
  };
}

export async function findExactDuplicate(
  prisma: PrismaClient,
  input: { languageId: string; cardType: CardType; contentHash: string },
) {
  return prisma.card.findUnique({
    where: {
      languageId_cardType_contentHash: {
        languageId: input.languageId,
        cardType: input.cardType,
        contentHash: input.contentHash,
      },
    },
  });
}

export async function countLibraryCandidates(
  prisma: PrismaClient,
  userId: string,
  input: LibrarySearchInput,
) {
  const result = await searchLibraryCards(prisma, userId, { ...input, take: 10 });
  return result.items.length;
}
