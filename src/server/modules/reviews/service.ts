import type { PrismaClient } from "@/generated/prisma/client";
import { getRuntimePrisma } from "@/server/db/runtime-client";
import { cursorPageArgs, normalizePageSize } from "@/server/db/pagination";
import type { TransactionClient } from "@/server/db/transaction";
import { DomainError } from "@/server/modules/errors";
import { requireLearnerLanguage } from "@/server/modules/content/access";
import { requirePrimaryTargetLanguage } from "@/server/modules/languages/service";
import {
  cancelPendingLearningReviewReminders,
  enqueuePendingLearningReviewReminders,
  scheduleLearningReviewReminders,
} from "@/server/modules/notifications/service";
import { SRS_ALGORITHM_VERSION, SRS_LIMITS } from "./config";
import { computeNextReview } from "./interval";
import { getReviewSchedule, toPublicSchedule } from "./lookup";
import { recallQualityFromOutcome } from "./quality";
import type { ReviewLanguageInput } from "./schemas";
import type { PublicReviewSchedule } from "./types";

export type { PublicReviewSchedule };
export { getReviewSchedule };

export type ReviewDeps = {
  prisma?: PrismaClient;
};

type ReviewDb = PrismaClient | TransactionClient;

export async function recordPracticeReview(
  db: ReviewDb,
  input: {
    userId: string;
    cardId: string;
    score: number;
    hintUsed: boolean;
    assistanceLevel: number;
    reviewedAt: Date;
  },
): Promise<PublicReviewSchedule> {
  const existingState = await db.userCardState.findUnique({
    where: { userId_cardId: { userId: input.userId, cardId: input.cardId } },
  });
  const existingSchedule = await db.reviewSchedule.findUnique({
    where: { userId_cardId: { userId: input.userId, cardId: input.cardId } },
  });

  const quality = recallQualityFromOutcome({
    score: input.score,
    hintUsed: input.hintUsed,
    assistanceLevel: input.assistanceLevel,
  });
  const next = computeNextReview(
    existingSchedule
      ? {
          reviewCount: existingSchedule.reviewCount,
          consecutiveSuccesses: existingSchedule.consecutiveSuccesses,
          intervalDays: existingSchedule.intervalDays,
          ease: existingSchedule.difficulty || SRS_LIMITS.defaultEase,
        }
      : null,
    quality,
    input.reviewedAt,
  );
  const suspended = existingState?.suspended ?? existingSchedule?.status === "SUSPENDED";

  await db.userCardState.upsert({
    where: { userId_cardId: { userId: input.userId, cardId: input.cardId } },
    update: {
      lastReviewedAt: input.reviewedAt,
      lastScore: input.score,
      exposureCount: { increment: 1 },
      suspended,
    },
    create: {
      userId: input.userId,
      cardId: input.cardId,
      lastReviewedAt: input.reviewedAt,
      lastScore: input.score,
      exposureCount: 1,
      suspended,
    },
  });

  const schedule = await db.reviewSchedule.upsert({
    where: { userId_cardId: { userId: input.userId, cardId: input.cardId } },
    update: {
      nextReviewAt: next.nextReviewAt,
      lastReviewedAt: input.reviewedAt,
      reviewCount: next.reviewCount,
      consecutiveSuccesses: next.consecutiveSuccesses,
      intervalDays: next.intervalDays,
      difficulty: next.ease,
      lastRecallQuality: quality,
      lastHintUsed: input.hintUsed,
      algorithmVersion: SRS_ALGORITHM_VERSION,
      status: suspended ? "SUSPENDED" : "ACTIVE",
    },
    create: {
      userId: input.userId,
      cardId: input.cardId,
      nextReviewAt: next.nextReviewAt,
      lastReviewedAt: input.reviewedAt,
      reviewCount: next.reviewCount,
      consecutiveSuccesses: next.consecutiveSuccesses,
      intervalDays: next.intervalDays,
      difficulty: next.ease,
      lastRecallQuality: quality,
      lastHintUsed: input.hintUsed,
      algorithmVersion: SRS_ALGORITHM_VERSION,
      status: suspended ? "SUSPENDED" : "ACTIVE",
    },
  });

  await cancelPendingLearningReviewReminders(db, input.userId, input.cardId);
  if (!suspended) {
    await scheduleLearningReviewReminders(db, {
      userId: input.userId,
      cardId: input.cardId,
      scheduledFor: schedule.nextReviewAt,
    });
  }

  return toPublicSchedule(schedule, suspended);
}

export async function enqueueReviewReminders(
  userId: string,
  cardId: string,
  prisma: PrismaClient,
): Promise<void> {
  await enqueuePendingLearningReviewReminders(prisma, userId, cardId);
}

export async function listDueReviews(
  userId: string,
  input: ReviewLanguageInput = {},
  deps: ReviewDeps = {},
) {
  const prisma = deps.prisma ?? getRuntimePrisma();
  const language = await resolveReviewLanguage(prisma, userId, input.languageId);
  const page = cursorPageArgs(input);
  const where = {
    userId,
    status: "ACTIVE" as const,
    nextReviewAt: { lte: new Date() },
    card: { languageId: language.id },
  };
  const [count, rows] = await Promise.all([
    prisma.reviewSchedule.count({ where }),
    prisma.reviewSchedule.findMany({
      where,
      orderBy: [{ nextReviewAt: "asc" }, { id: "asc" }],
      take: page.take,
      skip: page.skip,
      cursor: page.cursor,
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
  const take = normalizePageSize(input.take);
  return {
    language: { id: language.id, name: language.name, code: language.code },
    count,
    items: rows.map((row) => ({
      cardId: row.cardId,
      nextReviewAt: row.nextReviewAt,
      intervalDays: row.intervalDays,
      reviewCount: row.reviewCount,
      cardType: row.card.cardType,
      difficulty: row.card.difficulty,
      instructions: row.card.instructions,
    })),
    nextCursor: rows.length === take ? rows[rows.length - 1]?.id : undefined,
  };
}

export async function setReviewSuspended(
  userId: string,
  cardId: string,
  suspended: boolean,
  deps: ReviewDeps = {},
): Promise<PublicReviewSchedule> {
  const prisma = deps.prisma ?? getRuntimePrisma();
  const card = await prisma.card.findFirst({
    where: {
      id: cardId,
      OR: [{ visibility: "SHARED" }, { visibility: "PRIVATE", ownerUserId: userId }],
    },
    select: { id: true },
  });
  if (!card) {
    throw new DomainError("NOT_FOUND", "That card is not available.");
  }

  const schedule = await prisma.reviewSchedule.findUnique({
    where: { userId_cardId: { userId, cardId } },
  });
  if (!schedule) {
    throw new DomainError("NOT_FOUND", "No review schedule exists for this card yet.");
  }

  await prisma.userCardState.upsert({
    where: { userId_cardId: { userId, cardId } },
    update: { suspended },
    create: { userId, cardId, suspended },
  });
  const updated = await prisma.reviewSchedule.update({
    where: { id: schedule.id },
    data: { status: suspended ? "SUSPENDED" : "ACTIVE" },
  });

  if (suspended) {
    await cancelPendingLearningReviewReminders(prisma, userId, cardId);
  } else {
    await cancelPendingLearningReviewReminders(prisma, userId, cardId);
    await scheduleLearningReviewReminders(prisma, {
      userId,
      cardId,
      scheduledFor: updated.nextReviewAt,
    });
    await enqueueReviewReminders(userId, cardId, prisma);
  }

  return toPublicSchedule(updated, suspended);
}

async function resolveReviewLanguage(prisma: PrismaClient, userId: string, languageId?: string) {
  if (languageId) {
    return requireLearnerLanguage(prisma, userId, languageId);
  }
  const primary = await requirePrimaryTargetLanguage(userId);
  return primary.language;
}
