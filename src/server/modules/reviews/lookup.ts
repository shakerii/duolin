import type { PrismaClient, RecallQuality } from "@/generated/prisma/client";
import { getRuntimePrisma } from "@/server/db/runtime-client";
import type { PublicReviewSchedule } from "./types";

export async function getReviewSchedule(
  userId: string,
  cardId: string,
  prisma: PrismaClient = getRuntimePrisma(),
): Promise<PublicReviewSchedule | null> {
  const [schedule, state] = await Promise.all([
    prisma.reviewSchedule.findUnique({
      where: { userId_cardId: { userId, cardId } },
    }),
    prisma.userCardState.findUnique({
      where: { userId_cardId: { userId, cardId } },
    }),
  ]);
  if (!schedule) {
    return null;
  }
  return toPublicSchedule(schedule, state?.suspended ?? schedule.status === "SUSPENDED");
}

export async function listDueReviewSchedulesForReminders(prisma: PrismaClient, now: Date) {
  return prisma.reviewSchedule.findMany({
    where: { status: "ACTIVE", nextReviewAt: { lte: now } },
    take: 100,
    select: { userId: true, cardId: true, nextReviewAt: true },
  });
}

export function toPublicSchedule(
  schedule: {
    cardId: string;
    nextReviewAt: Date;
    lastReviewedAt: Date | null;
    reviewCount: number;
    consecutiveSuccesses: number;
    intervalDays: number;
    lastRecallQuality: RecallQuality | null;
    lastHintUsed: boolean;
    algorithmVersion: string;
    status: "ACTIVE" | "SUSPENDED";
  },
  suspended: boolean,
): PublicReviewSchedule {
  return {
    cardId: schedule.cardId,
    nextReviewAt: schedule.nextReviewAt,
    lastReviewedAt: schedule.lastReviewedAt,
    reviewCount: schedule.reviewCount,
    consecutiveSuccesses: schedule.consecutiveSuccesses,
    intervalDays: schedule.intervalDays,
    recallQuality: schedule.lastRecallQuality,
    hintUsed: schedule.lastHintUsed,
    algorithmVersion: schedule.algorithmVersion,
    status: schedule.status,
    suspended,
  };
}
