export const WEAKNESS_DETECTOR_VERSION = "weakness-detect.v1";

export const WEAKNESS_THRESHOLDS = {
  windowSize: 16,
  minObservations: 2,
  minNegativesToSuspect: 2,
  minNegativesToConfirm: 3,
  minProductionNegativesToConfirmProduction: 2,
  confirmConfidence: 0.5,
  improvingIndependentSuccesses: 2,
  resolutionIndependentSuccesses: 3,
  resolutionDistinctContexts: 2,
  reassessAfterDays: 21,
  recencyHalfLifeDays: 14,
} as const;
