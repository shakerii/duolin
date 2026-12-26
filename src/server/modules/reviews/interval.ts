import type { RecallQuality } from "@/generated/prisma/client";
import { SRS_LIMITS } from "./config";

export type ReviewScheduleSnapshot = {
  reviewCount: number;
  consecutiveSuccesses: number;
  intervalDays: number;
  ease: number;
};

export type NextReviewComputation = {
  reviewCount: number;
  consecutiveSuccesses: number;
  intervalDays: number;
  ease: number;
  nextReviewAt: Date;
};

export function computeNextReview(
  previous: ReviewScheduleSnapshot | null,
  quality: RecallQuality,
  now: Date,
): NextReviewComputation {
  const previousEase = previous?.ease && previous.ease > 0 ? previous.ease : SRS_LIMITS.defaultEase;
  const ease = clampEase(adjustEase(previousEase, quality));
  const firstReview = !previous || previous.reviewCount === 0;
  const consecutiveSuccesses = nextConsecutiveSuccesses(previous?.consecutiveSuccesses ?? 0, quality);
  const intervalDays = clampInterval(nextIntervalDays(previous, quality, ease, firstReview));
  const nextReviewAt = new Date(now.getTime() + intervalDays * 24 * 60 * 60 * 1000);

  return {
    reviewCount: (previous?.reviewCount ?? 0) + 1,
    consecutiveSuccesses,
    intervalDays,
    ease,
    nextReviewAt,
  };
}

function nextConsecutiveSuccesses(current: number, quality: RecallQuality): number {
  if (quality === "INCORRECT" || quality === "PARTIAL") {
    return 0;
  }
  return current + 1;
}

function nextIntervalDays(
  previous: ReviewScheduleSnapshot | null,
  quality: RecallQuality,
  ease: number,
  firstReview: boolean,
): number {
  if (quality === "INCORRECT") {
    return firstReview ? SRS_LIMITS.incorrectFirstIntervalDays : SRS_LIMITS.incorrectResetIntervalDays;
  }

  if (firstReview) {
    if (quality === "PARTIAL") {
      return SRS_LIMITS.partialFirstIntervalDays;
    }
    if (quality === "ASSISTED") {
      return SRS_LIMITS.assistedFirstIntervalDays;
    }
    if (quality === "HIGH_CONFIDENCE") {
      return SRS_LIMITS.highConfidenceFirstIntervalDays;
    }
    return SRS_LIMITS.independentFirstIntervalDays;
  }

  const base = Math.max(previous?.intervalDays ?? 0, SRS_LIMITS.minSubsequentIntervalDays / 24);
  if (quality === "PARTIAL") {
    return Math.max(SRS_LIMITS.minSubsequentIntervalDays, base * 1.2);
  }
  if (quality === "ASSISTED") {
    return Math.max(SRS_LIMITS.minSubsequentIntervalDays, base * 1.5);
  }
  if (quality === "HIGH_CONFIDENCE") {
    return Math.max(SRS_LIMITS.minSubsequentIntervalDays, base * ease * 1.15);
  }
  return Math.max(SRS_LIMITS.minSubsequentIntervalDays, base * ease);
}

function adjustEase(ease: number, quality: RecallQuality): number {
  if (quality === "INCORRECT") {
    return ease - 0.2;
  }
  if (quality === "PARTIAL") {
    return ease - 0.15;
  }
  if (quality === "ASSISTED") {
    return ease - 0.05;
  }
  if (quality === "HIGH_CONFIDENCE") {
    return ease + 0.1;
  }
  return ease + 0.05;
}

function clampEase(ease: number): number {
  return Number(Math.min(SRS_LIMITS.maxEase, Math.max(SRS_LIMITS.minEase, ease)).toFixed(3));
}

function clampInterval(intervalDays: number): number {
  return Number(Math.min(SRS_LIMITS.maxIntervalDays, Math.max(intervalDays, 0)).toFixed(5));
}
