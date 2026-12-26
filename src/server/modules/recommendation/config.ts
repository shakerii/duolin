export const RECOMMENDATION_VERSION = "recommend.v2";

export const RECOMMENDATION_WEIGHTS = {
  confirmedWeakness: 40,
  suspectedWeakness: 28,
  improvingWeakness: 18,
  reassessment: 22,
  examGoal: 16,
  combinedGoal: 10,
  goalSkill: 12,
  topicPriority: 8,
  dueReview: 36,
  difficultyFit: 14,
  diversitySkill: 10,
  diversityTopic: 6,
  diversityType: 4,
  recencyPenalty: 20,
  exposurePenalty: 3,
  missingSkillsPenalty: 12,
} as const;

export type RecommendationWeights = {
  [K in keyof typeof RECOMMENDATION_WEIGHTS]: number;
};

export const RECOMMENDATION_LIMITS = {
  candidateTake: 80,
  recentAttemptWindow: 8,
  recentCardCooldown: 3,
  recencyHours: 6,
  defaultAbility: 50,
} as const;

export const UNRESOLVED_WEAKNESS_STATUSES = [
  "SUSPECTED",
  "CONFIRMED",
  "IMPROVING",
  "REASSESSMENT_REQUIRED",
] as const;
