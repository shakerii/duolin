import { describe, expect, it } from "vitest";
import { RECOMMENDATION_WEIGHTS } from "./config";
import { chooseRecommendation, rankCards, type RankableCard, type RankingContext } from "./rank";

function card(overrides: Partial<RankableCard> & Pick<RankableCard, "id">): RankableCard {
  return {
    difficulty: 5,
    cardType: "MULTIPLE_CHOICE",
    skillIds: ["skill-reading"],
    skillNames: { "skill-reading": "Reading" },
    topicIds: ["topic-work"],
    goalIds: [],
    objectiveIds: [],
    exposureCount: 0,
    lastReviewedAt: null,
    suspended: false,
    dueReview: false,
    dueAt: null,
    ...overrides,
  };
}

function context(overrides: Partial<RankingContext> = {}): RankingContext {
  return {
    now: new Date("2026-12-25T12:00:00.000Z"),
    skillStates: [
      { skillId: "skill-reading", estimatedAbility: 50, status: "DEVELOPING", trend: "STABLE" },
      { skillId: "skill-writing", estimatedAbility: 40, status: "LEARNING", trend: "STABLE" },
    ],
    weaknesses: [],
    goals: [],
    topics: [],
    recentAttempts: [],
    ...overrides,
  };
}

describe("recommendation ranking", () => {
  it("prefers a card that targets an unresolved weakness", () => {
    const ranked = rankCards(
      [
        card({ id: "reading-card" }),
        card({
          id: "writing-card",
          skillIds: ["skill-writing"],
          skillNames: { "skill-writing": "Writing" },
          difficulty: 4,
        }),
      ],
      context({
        weaknesses: [
          {
            skillId: "skill-writing",
            skillName: "Writing",
            objectiveId: null,
            status: "CONFIRMED",
            confidence: 0.8,
          },
        ],
      }),
    );

    expect(ranked[0]?.card.id).toBe("writing-card");
    expect(ranked[0]?.factors.weakness).toBeGreaterThan(ranked[1]?.factors.weakness ?? 0);
  });

  it("matches difficulty to the current skill estimate", () => {
    const ranked = rankCards(
      [
        card({ id: "too-hard", difficulty: 9 }),
        card({ id: "near-ability", difficulty: 5 }),
      ],
      context(),
    );

    expect(ranked[0]?.card.id).toBe("near-ability");
    expect(ranked[0]?.factors.difficultyFit).toBeGreaterThan(ranked[1]?.factors.difficultyFit ?? 0);
  });

  it("ranks a due review above a new unseen card", () => {
    const ranked = rankCards(
      [
        card({ id: "new-card" }),
        card({ id: "due-card", dueReview: true, dueAt: new Date("2026-12-24T12:00:00.000Z"), exposureCount: 2 }),
      ],
      context(),
    );

    expect(ranked[0]?.card.id).toBe("due-card");
  });

  it("filters recently practiced cards when alternatives exist", () => {
    const ranked = rankCards(
      [card({ id: "just-seen" }), card({ id: "fresh", skillIds: ["skill-writing"], skillNames: { "skill-writing": "Writing" } })],
      context({
        recentAttempts: [{ cardId: "just-seen", skillIds: ["skill-reading"], topicIds: ["topic-work"], cardType: "MULTIPLE_CHOICE" }],
      }),
    );

    expect(ranked.map((item) => item.card.id)).toEqual(["fresh"]);
  });

  it("does not require an LLM to choose a card and records an explainable reason", () => {
    const decision = chooseRecommendation(
      [
        card({ id: "reading-card" }),
        card({
          id: "writing-card",
          skillIds: ["skill-writing"],
          skillNames: { "skill-writing": "Writing" },
        }),
      ],
      context({
        weaknesses: [
          {
            skillId: "skill-writing",
            skillName: "Writing",
            objectiveId: null,
            status: "CONFIRMED",
            confidence: 0.7,
          },
        ],
        goals: [
          {
            goalId: "goal-ielts",
            name: "IELTS Academic",
            category: "EXAM",
            priority: 2,
            skillIds: ["skill-writing", "skill-reading"],
          },
        ],
      }),
    );

    expect(decision.card?.id).toBe("writing-card");
    expect(decision.reasonCode).toBe("WEAKNESS");
    expect(decision.reason).toContain("Writing");
    expect(decision.needsGeneration).toBe(false);
    expect(decision.rankingVersion).toBe("recommend.v2");
  });

  it("flags generation when no library card covers the target weakness", () => {
    const decision = chooseRecommendation(
      [card({ id: "reading-card" })],
      context({
        weaknesses: [
          {
            skillId: "skill-writing",
            skillName: "Writing",
            objectiveId: "obj-incident",
            status: "CONFIRMED",
            confidence: 0.9,
          },
        ],
      }),
    );

    expect(decision.card?.id).toBe("reading-card");
    expect(decision.needsGeneration).toBe(true);
    expect(decision.targetSkillId).toBe("skill-writing");
    expect(decision.targetObjectiveId).toBe("obj-incident");
  });

  it("uses configurable weights", () => {
    const ranked = rankCards(
      [
        card({ id: "goal-card", skillIds: ["skill-reading"], skillNames: { "skill-reading": "Reading" } }),
        card({
          id: "other-card",
          skillIds: ["skill-writing"],
          skillNames: { "skill-writing": "Writing" },
        }),
      ],
      context({
        goals: [
          {
            goalId: "goal-general",
            name: "General English",
            category: "GENERAL",
            priority: 1,
            skillIds: ["skill-writing"],
          },
        ],
      }),
      { ...RECOMMENDATION_WEIGHTS, goalSkill: 80, difficultyFit: 0, diversitySkill: 0, diversityTopic: 0, diversityType: 0 },
    );

    expect(ranked[0]?.card.id).toBe("other-card");
  });

  it("boosts a card that serves two active goals together", () => {
    const ranked = rankCards(
      [
        card({
          id: "combined-card",
          skillIds: ["skill-speaking", "skill-professional"],
          skillNames: { "skill-speaking": "Speaking", "skill-professional": "Professional vocabulary" },
        }),
        card({
          id: "single-goal-card",
          skillIds: ["skill-speaking"],
          skillNames: { "skill-speaking": "Speaking" },
        }),
      ],
      context({
        skillStates: [
          { skillId: "skill-speaking", estimatedAbility: 50, status: "DEVELOPING", trend: "STABLE" },
          { skillId: "skill-professional", estimatedAbility: 48, status: "DEVELOPING", trend: "STABLE" },
        ],
        goals: [
          {
            goalId: "goal-ielts",
            name: "IELTS Academic",
            category: "EXAM",
            priority: 2,
            skillIds: ["skill-speaking"],
          },
          {
            goalId: "goal-se",
            name: "Software engineering communication",
            category: "PROFESSIONAL",
            priority: 1,
            skillIds: ["skill-professional"],
          },
        ],
      }),
    );

    expect(ranked[0]?.card.id).toBe("combined-card");
    expect(ranked[0]?.factors.combinedGoal).toBeGreaterThan(0);
  });
});
