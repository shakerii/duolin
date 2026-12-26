import type { GoalCategory, WeaknessStatus } from "@/generated/prisma/client";
import {
  RECOMMENDATION_LIMITS,
  RECOMMENDATION_VERSION,
  RECOMMENDATION_WEIGHTS,
  type RecommendationWeights,
} from "./config";

export type RankableCard = {
  id: string;
  difficulty: number;
  cardType: string;
  skillIds: string[];
  skillNames: Record<string, string>;
  topicIds: string[];
  goalIds: string[];
  objectiveIds: string[];
  exposureCount: number;
  lastReviewedAt: Date | null;
  suspended: boolean;
  dueReview: boolean;
  dueAt: Date | null;
};

export type RankingSkillState = {
  skillId: string;
  estimatedAbility: number;
  status: string;
  trend: string;
};

export type RankingWeakness = {
  skillId: string;
  skillName: string;
  objectiveId: string | null;
  status: WeaknessStatus;
  confidence: number;
};

export type RankingGoal = {
  goalId: string;
  name: string;
  category: GoalCategory;
  priority: number;
  skillIds: string[];
};

export type RankingTopic = {
  topicId: string;
  priority: number;
};

export type RankingAttempt = {
  cardId: string;
  skillIds: string[];
  topicIds: string[];
  cardType: string;
};

export type RankingContext = {
  now: Date;
  skillStates: RankingSkillState[];
  weaknesses: RankingWeakness[];
  goals: RankingGoal[];
  topics: RankingTopic[];
  recentAttempts: RankingAttempt[];
};

export type RankingFactors = {
  weakness: number;
  examGoal: number;
  combinedGoal: number;
  goalSkill: number;
  topic: number;
  dueReview: number;
  difficultyFit: number;
  diversity: number;
  recencyPenalty: number;
  exposurePenalty: number;
  missingSkillsPenalty: number;
};

export type RankedCard = {
  card: RankableCard;
  score: number;
  factors: RankingFactors;
  targetSkillId: string | null;
  targetObjectiveId: string | null;
};

export type RecommendationReasonCode =
  | "DUE_REVIEW"
  | "WEAKNESS"
  | "EXAM_GOAL"
  | "GOAL_SKILL"
  | "DIFFICULTY_MATCH"
  | "DIVERSITY"
  | "LIBRARY_FALLBACK"
  | "MANUAL"
  | "NEEDS_GENERATION";

export type RankingDecision = {
  rankingVersion: string;
  card: RankableCard | null;
  score: number;
  factors: RankingFactors | null;
  reasonCode: RecommendationReasonCode;
  reason: string;
  expectedBenefit: string;
  priority: number;
  needsGeneration: boolean;
  targetSkillId: string | null;
  targetObjectiveId: string | null;
  targetTopicId: string | null;
  targetDifficulty: number;
  targetGoalId: string | null;
  targetGoalIds: string[];
  ranked: RankedCard[];
};

const EMPTY_FACTORS: RankingFactors = {
  weakness: 0,
  examGoal: 0,
  combinedGoal: 0,
  goalSkill: 0,
  topic: 0,
  dueReview: 0,
  difficultyFit: 0,
  diversity: 0,
  recencyPenalty: 0,
  exposurePenalty: 0,
  missingSkillsPenalty: 0,
};

export function abilityToDifficulty(ability: number): number {
  return Math.min(10, Math.max(0, Math.round(ability / 10)));
}

export function rankCards(
  cards: RankableCard[],
  context: RankingContext,
  weights: RecommendationWeights = RECOMMENDATION_WEIGHTS,
): RankedCard[] {
  const eligible = cards.filter((card) => !card.suspended);
  const cooled = applyRecencyFilter(eligible, context);
  const pool = cooled.length > 0 ? cooled : eligible;

  return pool
    .map((card) => scoreCard(card, context, weights))
    .sort((left, right) => {
      if (right.score !== left.score) {
        return right.score - left.score;
      }
      if (left.card.difficulty !== right.card.difficulty) {
        return left.card.difficulty - right.card.difficulty;
      }
      return left.card.id.localeCompare(right.card.id);
    });
}

export function chooseRecommendation(
  cards: RankableCard[],
  context: RankingContext,
  weights: RecommendationWeights = RECOMMENDATION_WEIGHTS,
): RankingDecision {
  const ranked = rankCards(cards, context, weights);
  const target = resolveGenerationTarget(context);
  const winner = ranked[0] ?? null;
  const coversTarget = Boolean(
    winner && target.skillId && winner.card.skillIds.includes(target.skillId),
  );
  const needsGeneration = ranked.length === 0 || Boolean(target.skillId && !coversTarget);

  if (!winner) {
    return {
      rankingVersion: RECOMMENDATION_VERSION,
      card: null,
      score: 0,
      factors: null,
      reasonCode: "NEEDS_GENERATION",
      reason: target.skillName
        ? `No approved practice card currently covers ${target.skillName}. A small validated batch can be generated.`
        : "No approved practice card is available yet. A small validated batch can be generated.",
      expectedBenefit: "Create library content for the current learning objective.",
      priority: 50,
      needsGeneration: true,
      targetSkillId: target.skillId,
      targetObjectiveId: target.objectiveId,
      targetTopicId: target.topicId,
      targetDifficulty: target.difficulty,
      targetGoalId: target.goalId,
      targetGoalIds: context.goals.map((goal) => goal.goalId),
      ranked,
    };
  }

  const explained = explainWinner(winner, context, needsGeneration, target);
  return {
    rankingVersion: RECOMMENDATION_VERSION,
    card: winner.card,
    score: winner.score,
    factors: winner.factors,
    ...explained,
    needsGeneration,
    targetSkillId: needsGeneration ? target.skillId ?? winner.targetSkillId : winner.targetSkillId ?? target.skillId,
    targetObjectiveId: needsGeneration
      ? target.objectiveId ?? winner.targetObjectiveId
      : winner.targetObjectiveId ?? target.objectiveId,
    targetTopicId: needsGeneration ? target.topicId ?? winner.card.topicIds[0] ?? null : winner.card.topicIds[0] ?? target.topicId,
    targetDifficulty: target.difficulty,
    targetGoalId: target.goalId,
    targetGoalIds: context.goals.map((goal) => goal.goalId),
    ranked,
  };
}

function applyRecencyFilter(cards: RankableCard[], context: RankingContext): RankableCard[] {
  const recentIds = new Set(
    context.recentAttempts.slice(0, RECOMMENDATION_LIMITS.recentCardCooldown).map((attempt) => attempt.cardId),
  );
  const remaining = cards.filter((card) => !recentIds.has(card.id));
  return remaining.length > 0 ? remaining : cards;
}

function scoreCard(card: RankableCard, context: RankingContext, weights: RecommendationWeights): RankedCard {
  const weakness = scoreWeakness(card, context.weaknesses, weights);
  const examGoal = scoreExamGoal(card, context.goals, weights);
  const combinedGoal = scoreCombinedGoal(card, context.goals, weights);
  const goalSkill = scoreGoalSkill(card, context.goals, weights);
  const topic = scoreTopic(card, context.topics, weights);
  const dueReview = card.dueReview ? weights.dueReview : 0;
  const difficultyFit = scoreDifficulty(card, context, weights);
  const diversity = scoreDiversity(card, context, weights);
  const recencyPenalty = scoreRecency(card, context, weights);
  const exposurePenalty = Math.min(18, card.exposureCount * weights.exposurePenalty);
  const missingSkillsPenalty = card.skillIds.length === 0 ? weights.missingSkillsPenalty : 0;

  const factors: RankingFactors = {
    weakness: weakness.score,
    examGoal,
    combinedGoal,
    goalSkill,
    topic,
    dueReview,
    difficultyFit,
    diversity,
    recencyPenalty,
    exposurePenalty,
    missingSkillsPenalty,
  };

  const score =
    factors.weakness +
    factors.examGoal +
    factors.combinedGoal +
    factors.goalSkill +
    factors.topic +
    factors.dueReview +
    factors.difficultyFit +
    factors.diversity -
    factors.recencyPenalty -
    factors.exposurePenalty -
    factors.missingSkillsPenalty;

  return {
    card,
    score: Number(score.toFixed(3)),
    factors,
    targetSkillId: weakness.skillId ?? card.skillIds[0] ?? null,
    targetObjectiveId: weakness.objectiveId ?? card.objectiveIds[0] ?? null,
  };
}

function scoreWeakness(
  card: RankableCard,
  weaknesses: RankingWeakness[],
  weights: RecommendationWeights,
): { score: number; skillId: string | null; objectiveId: string | null } {
  let best = 0;
  let skillId: string | null = null;
  let objectiveId: string | null = null;

  for (const weakness of weaknesses) {
    if (!card.skillIds.includes(weakness.skillId)) {
      continue;
    }
    const statusWeight = weaknessStatusWeight(weakness.status, weights);
    const objectiveBonus =
      weakness.objectiveId && card.objectiveIds.includes(weakness.objectiveId) ? 4 : 0;
    const score = statusWeight * (0.55 + 0.45 * weakness.confidence) + objectiveBonus;
    if (score > best) {
      best = score;
      skillId = weakness.skillId;
      objectiveId = weakness.objectiveId;
    }
  }

  return { score: best, skillId, objectiveId };
}

function weaknessStatusWeight(status: WeaknessStatus, weights: RecommendationWeights): number {
  switch (status) {
    case "CONFIRMED":
      return weights.confirmedWeakness;
    case "REASSESSMENT_REQUIRED":
      return weights.reassessment;
    case "SUSPECTED":
      return weights.suspectedWeakness;
    case "IMPROVING":
      return weights.improvingWeakness;
    default:
      return 0;
  }
}

function scoreExamGoal(card: RankableCard, goals: RankingGoal[], weights: RecommendationWeights): number {
  const examGoals = goals.filter((goal) => goal.category === "EXAM");
  if (examGoals.length === 0) {
    return 0;
  }
  const matched = examGoals.some(
    (goal) => card.goalIds.includes(goal.goalId) || goal.skillIds.some((skillId) => card.skillIds.includes(skillId)),
  );
  return matched ? weights.examGoal : 0;
}

function scoreGoalSkill(card: RankableCard, goals: RankingGoal[], weights: RecommendationWeights): number {
  if (goals.length === 0) {
    return 0;
  }
  const matched = goals.some((goal) => goalMatchesCard(goal, card));
  return matched ? weights.goalSkill : 0;
}

function scoreCombinedGoal(card: RankableCard, goals: RankingGoal[], weights: RecommendationWeights): number {
  const matched = goals.filter((goal) => goalMatchesCard(goal, card));
  return matched.length >= 2 ? weights.combinedGoal : 0;
}

function goalMatchesCard(goal: RankingGoal, card: RankableCard): boolean {
  return card.goalIds.includes(goal.goalId) || goal.skillIds.some((skillId) => card.skillIds.includes(skillId));
}

function scoreTopic(card: RankableCard, topics: RankingTopic[], weights: RecommendationWeights): number {
  if (topics.length === 0 || card.topicIds.length === 0) {
    return 0;
  }
  const maxPriority = Math.max(...topics.map((topic) => topic.priority), 1);
  const matched = topics.filter((topic) => card.topicIds.includes(topic.topicId));
  if (matched.length === 0) {
    return 0;
  }
  const best = Math.max(...matched.map((topic) => topic.priority));
  return weights.topicPriority * (best / maxPriority);
}

function scoreDifficulty(card: RankableCard, context: RankingContext, weights: RecommendationWeights): number {
  const ability = cardAbility(card, context);
  const target = ability / 10;
  const distance = Math.abs(card.difficulty - target);
  const fit = Math.max(0, 1 - distance / 5);
  return weights.difficultyFit * fit;
}

function cardAbility(card: RankableCard, context: RankingContext): number {
  const abilities = card.skillIds
    .map((skillId) => context.skillStates.find((state) => state.skillId === skillId)?.estimatedAbility)
    .filter((value): value is number => typeof value === "number");
  if (abilities.length === 0) {
    return RECOMMENDATION_LIMITS.defaultAbility;
  }
  return abilities.reduce((sum, value) => sum + value, 0) / abilities.length;
}

function scoreDiversity(card: RankableCard, context: RankingContext, weights: RecommendationWeights): number {
  const recent = context.recentAttempts.slice(0, RECOMMENDATION_LIMITS.recentAttemptWindow);
  if (recent.length === 0) {
    return weights.diversitySkill * 0.4;
  }
  const recentSkills = new Set(recent.flatMap((attempt) => attempt.skillIds));
  const recentTopics = new Set(recent.flatMap((attempt) => attempt.topicIds));
  const recentTypes = new Set(recent.map((attempt) => attempt.cardType));
  let score = 0;
  if (card.skillIds.some((skillId) => !recentSkills.has(skillId))) {
    score += weights.diversitySkill;
  }
  if (card.topicIds.some((topicId) => !recentTopics.has(topicId))) {
    score += weights.diversityTopic;
  }
  if (!recentTypes.has(card.cardType)) {
    score += weights.diversityType;
  }
  return score;
}

function scoreRecency(card: RankableCard, context: RankingContext, weights: RecommendationWeights): number {
  if (!card.lastReviewedAt) {
    return 0;
  }
  const hours = (context.now.getTime() - card.lastReviewedAt.getTime()) / 3_600_000;
  if (hours >= RECOMMENDATION_LIMITS.recencyHours) {
    return 0;
  }
  return weights.recencyPenalty * (1 - hours / RECOMMENDATION_LIMITS.recencyHours);
}

function resolveGenerationTarget(context: RankingContext): {
  skillId: string | null;
  skillName: string | null;
  objectiveId: string | null;
  topicId: string | null;
  difficulty: number;
  goalId: string | null;
} {
  const weakness = [...context.weaknesses].sort((left, right) => {
    const leftWeight = weaknessStatusWeight(left.status, RECOMMENDATION_WEIGHTS) * left.confidence;
    const rightWeight = weaknessStatusWeight(right.status, RECOMMENDATION_WEIGHTS) * right.confidence;
    return rightWeight - leftWeight;
  })[0];

  const examGoal = [...context.goals]
    .filter((goal) => goal.category === "EXAM")
    .sort((left, right) => right.priority - left.priority)[0];
  const primaryGoal = examGoal ?? [...context.goals].sort((left, right) => right.priority - left.priority)[0];
  const weakestState = [...context.skillStates].sort((left, right) => left.estimatedAbility - right.estimatedAbility)[0];
  const topic = [...context.topics].sort((left, right) => right.priority - left.priority)[0];

  const skillId = weakness?.skillId ?? primaryGoal?.skillIds[0] ?? weakestState?.skillId ?? null;
  const ability =
    context.skillStates.find((state) => state.skillId === skillId)?.estimatedAbility ??
    RECOMMENDATION_LIMITS.defaultAbility;

  return {
    skillId,
    skillName: weakness?.skillName ?? null,
    objectiveId: weakness?.objectiveId ?? null,
    topicId: topic?.topicId ?? null,
    difficulty: abilityToDifficulty(ability),
    goalId: primaryGoal?.goalId ?? null,
  };
}

function explainWinner(
  winner: RankedCard,
  context: RankingContext,
  needsGeneration: boolean,
  target: { skillName: string | null },
): Pick<RankingDecision, "reasonCode" | "reason" | "expectedBenefit" | "priority"> {
  const skillName =
    (winner.targetSkillId && winner.card.skillNames[winner.targetSkillId]) ||
    Object.values(winner.card.skillNames)[0] ||
    "the current learning objective";

  if (winner.factors.dueReview > 0) {
    return {
      reasonCode: "DUE_REVIEW",
      reason: "This card is due for review, so it is ranked ahead of new practice.",
      expectedBenefit: "Retrieve previously practiced material before it fades.",
      priority: 100,
    };
  }

  if (winner.factors.weakness > 0) {
    const weakness = context.weaknesses.find((item) => item.skillId === winner.targetSkillId);
    const statusLabel = weakness ? weakness.status.replaceAll("_", " ").toLowerCase() : "unresolved";
    return {
      reasonCode: "WEAKNESS",
      reason: `This card targets ${skillName}, which has a ${statusLabel} weakness from recent evidence.`,
      expectedBenefit: `Collect more evidence on ${skillName} near the current estimate.`,
      priority: weakness?.status === "CONFIRMED" ? 90 : 80,
    };
  }

  if (winner.factors.examGoal > 0) {
    const examGoal = context.goals.find((goal) => goal.category === "EXAM");
    const otherGoals = context.goals.filter(
      (goal) => goal.goalId !== examGoal?.goalId && goalMatchesCard(goal, winner.card),
    );
    const combined =
      otherGoals.length > 0
        ? ` It also serves ${otherGoals.map((goal) => goal.name).join(" and ")}.`
        : "";
    return {
      reasonCode: "EXAM_GOAL",
      reason: `This card matches ${examGoal?.name ?? "an exam goal"} and stays close to the current skill estimate.${combined}`,
      expectedBenefit: "Practice a skill tied to an active exam goal without dropping other useful goals.",
      priority: 70,
    };
  }

  if (winner.factors.combinedGoal > 0) {
    const matched = context.goals.filter((goal) => goalMatchesCard(goal, winner.card));
    return {
      reasonCode: "GOAL_SKILL",
      reason: `This card supports ${matched.map((goal) => goal.name).join(" and ")} together.`,
      expectedBenefit: "Practice a scenario that serves more than one active goal.",
      priority: 65,
    };
  }

  if (winner.factors.goalSkill > 0) {
    return {
      reasonCode: "GOAL_SKILL",
      reason: `This card practices ${skillName}, which is tied to an active learning goal.`,
      expectedBenefit: "Spend the next attempt on a goal-relevant skill.",
      priority: 60,
    };
  }

  if (winner.factors.diversity >= winner.factors.difficultyFit && winner.factors.diversity > 0) {
    return {
      reasonCode: "DIVERSITY",
      reason: "This card varies skill, topic, or activity type compared with recent attempts.",
      expectedBenefit: "Avoid repeating the same context while keeping practice useful.",
      priority: 45,
    };
  }

  if (winner.factors.difficultyFit > 0) {
    return {
      reasonCode: "DIFFICULTY_MATCH",
      reason: `This card is close to the current estimate for ${skillName}.`,
      expectedBenefit: "Practice at a difficulty near current ability.",
      priority: 40,
    };
  }

  return {
    reasonCode: "LIBRARY_FALLBACK",
    reason: needsGeneration
      ? `This library card is the best available match while more content is generated for ${target.skillName ?? skillName}.`
      : "This approved library card is the best available match for the current learner state.",
    expectedBenefit: "Keep practicing with reusable library content.",
    priority: 30,
  };
}

export function emptyRankingFactors(): RankingFactors {
  return { ...EMPTY_FACTORS };
}
