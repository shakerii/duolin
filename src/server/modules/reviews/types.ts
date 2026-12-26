import type { RecallQuality } from "@/generated/prisma/client";

export type PublicReviewSchedule = {
  cardId: string;
  nextReviewAt: Date;
  lastReviewedAt: Date | null;
  reviewCount: number;
  consecutiveSuccesses: number;
  intervalDays: number;
  recallQuality: RecallQuality | null;
  hintUsed: boolean;
  algorithmVersion: string;
  status: "ACTIVE" | "SUSPENDED";
  suspended: boolean;
};
