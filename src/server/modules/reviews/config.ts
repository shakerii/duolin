export const SRS_ALGORITHM_VERSION = "srs.v1";

export const SRS_LIMITS = {
  minEase: 1.3,
  maxEase: 3.0,
  defaultEase: 2.5,
  maxIntervalDays: 180,
  incorrectFirstIntervalDays: 10 / (24 * 60),
  partialFirstIntervalDays: 0.5,
  assistedFirstIntervalDays: 1,
  independentFirstIntervalDays: 1,
  highConfidenceFirstIntervalDays: 3,
  incorrectResetIntervalDays: 1,
  minSubsequentIntervalDays: 1,
} as const;

export const RECALL_SCORE_THRESHOLDS = {
  incorrectBelow: 0.4,
  partialBelow: 0.7,
  highConfidenceAt: 0.9,
} as const;
