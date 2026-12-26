import { describe, expect, it } from "vitest";
import { evaluationResultSchema } from "@/server/ai/schemas/evaluation";
import { MockLLMProvider } from "@/server/ai/providers/mock-provider";
import { evaluateFillInTheBlank, evaluateMultipleChoice } from "./closed";
import { coerceEvaluationOutput } from "./coerce";
import { evaluatePracticeAnswer } from "./evaluate";
import { GOAL_FRAMEWORK_CATALOG } from "@/server/modules/catalog/goal-frameworks";
import { selectRubric, type RubricGoalFramework } from "./rubrics";

const prismaStub = {
  promptVersion: {
    findUnique: async () => null,
    create: async () => ({}),
  },
  aIUsage: {
    create: async () => ({}),
  },
} as never;

describe("evaluation schema", () => {
  it("accepts a complete structured evaluation", () => {
    const parsed = evaluationResultSchema.parse({
      overallScore: 0.8,
      dimensionScores: { "task-achievement": 0.8, clarity: 0.7 },
      dimensionConfidence: { "task-achievement": 0.7, clarity: 0.7 },
      supportingEvidence: ["The response names the failure."],
      detectedErrors: [],
      suggestedCorrections: [],
      positiveObservations: ["The next step is clear."],
      learnerFeedback: "The response covers the task.",
    });

    expect(parsed.overallScore).toBe(0.8);
  });

  it("rejects scores outside 0-1", () => {
    expect(() =>
      evaluationResultSchema.parse({
        overallScore: 1.4,
        dimensionScores: { clarity: 0.7 },
        dimensionConfidence: { clarity: 0.7 },
        supportingEvidence: ["ok"],
        detectedErrors: [],
        suggestedCorrections: [],
        positiveObservations: [],
        learnerFeedback: "Too high.",
      }),
    ).toThrow();
  });
});

describe("rubric selection", () => {
  it("does not score pronunciation on multiple choice", () => {
    const rubric = selectRubric({
      cardType: "MULTIPLE_CHOICE",
      cardRubric: { dimensions: ["recognition", "pronunciation"], notes: "Choose the supported option." },
      skillSlugs: ["speaking.pronunciation"],
      objectiveTitles: [],
      goalCategories: ["GENERAL"],
    });

    expect(rubric.dimensions.map((dimension) => dimension.id)).toEqual(["recognition", "accuracy"]);
  });

  it("marks exam goals as unofficial", () => {
    const rubric = selectRubric({
      cardType: "SHORT_ANSWER",
      cardRubric: { dimensions: ["task-achievement", "clarity"], notes: "Cover both points." },
      skillSlugs: ["writing"],
      objectiveTitles: ["Incident communication language"],
      goalCategories: ["EXAM"],
    });

    expect(rubric.unofficialExamScore).toBe(true);
    expect(rubric.dimensions.some((dimension) => dimension.id === "pronunciation")).toBe(false);
  });

  it("uses distinct IELTS, TOEFL, and PTE short-answer rubrics", () => {
    const ielts = selectRubric({
      cardType: "SHORT_ANSWER",
      cardRubric: null,
      skillSlugs: ["writing"],
      objectiveTitles: [],
      goalCategories: ["EXAM"],
      frameworks: [frameworkFromCatalog("ielts-academic", 3)],
    });
    const toefl = selectRubric({
      cardType: "SHORT_ANSWER",
      cardRubric: null,
      skillSlugs: ["writing"],
      objectiveTitles: [],
      goalCategories: ["EXAM"],
      frameworks: [frameworkFromCatalog("toefl-ibt", 3)],
    });
    const pte = selectRubric({
      cardType: "SHORT_ANSWER",
      cardRubric: null,
      skillSlugs: ["writing"],
      objectiveTitles: [],
      goalCategories: ["EXAM"],
      frameworks: [frameworkFromCatalog("pte-academic", 3)],
    });

    expect(ielts.version).toBe("ielts-academic.v1.short-answer");
    expect(toefl.version).toBe("toefl-ibt.v1.short-answer");
    expect(pte.version).toBe("pte-academic.v1.short-answer");
    expect(ielts.dimensions.map((dimension) => dimension.id)).toEqual([
      "task-response",
      "coherence-cohesion",
      "lexical-resource",
      "grammatical-range",
    ]);
    expect(toefl.dimensions.map((dimension) => dimension.id)).toEqual([
      "topic-development",
      "organization",
      "language-use",
    ]);
    expect(pte.dimensions.map((dimension) => dimension.id)).toEqual([
      "content",
      "form",
      "grammar",
      "vocabulary",
      "spelling",
    ]);
    expect(ielts.unofficialDisclaimer).toMatch(/unofficial/i);
  });

  it("keeps a higher-priority exam rubric when goals are combined", () => {
    const rubric = selectRubric({
      cardType: "SHORT_ANSWER",
      cardRubric: null,
      skillSlugs: ["speaking.coherence", "vocabulary.professional"],
      objectiveTitles: ["Incident communication language"],
      goalCategories: ["EXAM", "PROFESSIONAL"],
      frameworks: [
        frameworkFromCatalog("ielts-academic", 4),
        frameworkFromCatalog("software-engineering-communication", 2),
      ],
    });

    expect(rubric.version).toBe("ielts-academic.v1.short-answer");
    expect(rubric.appliedGoalIds).toEqual(["goal-ielts-academic", "goal-software-engineering-communication"]);
    expect(rubric.notes).toContain("IELTS Academic");
    expect(rubric.notes).toContain("Software engineering communication");
  });
});

function frameworkFromCatalog(goalSlug: string, priority: number): RubricGoalFramework {
  const seed = GOAL_FRAMEWORK_CATALOG.find((item) => item.goalSlug === goalSlug);
  if (!seed) {
    throw new Error(`Missing framework ${goalSlug}`);
  }
  return {
    configId: `config-${goalSlug}`,
    goalId: `goal-${goalSlug}`,
    goalName: seed.title,
    category: seed.unofficialScoreMapping ? "EXAM" : "PROFESSIONAL",
    priority,
    slug: seed.slug,
    skillSlugs: [...seed.skillSlugs],
    rubrics: {
      MULTIPLE_CHOICE: { dimensions: [...seed.rubrics.MULTIPLE_CHOICE.dimensions], notes: seed.rubrics.MULTIPLE_CHOICE.notes },
      FILL_IN_THE_BLANK: {
        dimensions: [...seed.rubrics.FILL_IN_THE_BLANK.dimensions],
        notes: seed.rubrics.FILL_IN_THE_BLANK.notes,
      },
      SHORT_ANSWER: { dimensions: [...seed.rubrics.SHORT_ANSWER.dimensions], notes: seed.rubrics.SHORT_ANSWER.notes },
    },
    unofficialScoreMapping: seed.unofficialScoreMapping,
    isCustom: false,
  };
}

describe("closed-type scoring", () => {
  const rubric = selectRubric({
    cardType: "MULTIPLE_CHOICE",
    cardRubric: null,
    skillSlugs: ["reading"],
    objectiveTitles: [],
    goalCategories: [],
  });

  it("scores a correct multiple-choice answer on recognition and accuracy", () => {
    const result = evaluateMultipleChoice({
      content: {
        prompt: "Why did the deploy slip?",
        options: [
          { id: "a", text: "The migration ran longer than planned." },
          { id: "b", text: "The office was closed." },
          { id: "c", text: "The invoice was paid twice." },
        ],
      },
      expectedAnswer: { correctOptionId: "a" },
      answer: { optionId: "a" },
      rubric,
      suggestedNextObjectiveId: null,
    });

    expect(result.overallScore).toBe(1);
    expect(result.dimensionScores.recognition).toBe(1);
    expect(result.dimensionScores.accuracy).toBe(1);
    expect(result.modality).toBe("RECOGNITION");
    expect(result.evaluatorKind).toBe("DETERMINISTIC");
  });

  it("gives partial credit when only some blanks match", () => {
    const fitbRubric = selectRubric({
      cardType: "FILL_IN_THE_BLANK",
      cardRubric: null,
      skillSlugs: ["grammar.tenses"],
      objectiveTitles: [],
      goalCategories: [],
    });
    const result = evaluateFillInTheBlank({
      content: {
        prompt: "Complete the sentence.",
        textWithBlanks: "Yesterday they {{blank1}} the report and {{blank2}} the client.",
        blanks: [{ id: "blank1" }, { id: "blank2" }],
      },
      expectedAnswer: {
        blanks: [
          { id: "blank1", acceptedAnswers: ["sent"] },
          { id: "blank2", acceptedAnswers: ["updated"] },
        ],
      },
      answer: {
        blanks: [
          { id: "blank1", value: "sent" },
          { id: "blank2", value: "forgot" },
        ],
      },
      rubric: fitbRubric,
      suggestedNextObjectiveId: null,
    });

    expect(result.dimensionScores.accuracy).toBe(0.5);
    expect(result.overallScore).toBeGreaterThan(0);
    expect(result.overallScore).toBeLessThan(1);
    expect(result.detectedErrors.length).toBeGreaterThan(0);
  });
});

describe("evaluation coercion", () => {
  it("turns live-model string lists and 0-100 scores into the evaluation contract", () => {
    const coerced = coerceEvaluationOutput({
      overallScore: 82,
      dimensionScores: { clarity: 80 },
      dimensionConfidence: { clarity: 70 },
      supportingEvidence: "The response names the failure.",
      detectedErrors: "The next step is vague.",
      suggestedCorrections: "State the next action.",
      positiveObservations: "The problem is clear.",
      learnerFeedback: "Usable practice response.",
    }) as {
      overallScore: number;
      supportingEvidence: string[];
      dimensionScores: Record<string, number>;
    };

    expect(coerced.overallScore).toBe(0.82);
    expect(coerced.dimensionScores.clarity).toBe(0.8);
    expect(coerced.supportingEvidence).toEqual(["The response names the failure."]);
  });

  it("clips oversized live-model evidence so Zod validation can accept the result", () => {
    const longEvidence = "The response names the failure and next step. ".repeat(20);
    const coerced = coerceEvaluationOutput({
      overallScore: 0.7,
      dimensionScores: { clarity: 0.7 },
      dimensionConfidence: { clarity: 0.6 },
      supportingEvidence: [longEvidence],
      detectedErrors: [],
      suggestedCorrections: [],
      positiveObservations: [],
      learnerFeedback: "Usable practice response. ".repeat(80),
    }) as {
      supportingEvidence: string[];
      learnerFeedback: string;
    };

    expect(coerced.supportingEvidence[0]?.length).toBeLessThanOrEqual(400);
    expect(coerced.learnerFeedback.length).toBeLessThanOrEqual(1200);
    expect(coerced.supportingEvidence[0]?.startsWith("The response names the failure")).toBe(true);
  });
});

describe("open evaluation", () => {
  it("uses the mock LLM path and validates the structured result", async () => {
    const result = await evaluatePracticeAnswer({
      prisma: {
        promptVersion: {
          findUnique: async () => null,
          create: async () => ({}),
        },
        aIUsage: {
          create: async () => ({}),
        },
      } as never,
      provider: new MockLLMProvider(),
      userId: "user-1",
      cardType: "SHORT_ANSWER",
      languageName: "English",
      instructions: "Answer in one or two sentences.",
      scenario: "A colleague asks for an update.",
      content: { prompt: "Explain what failed and what you will do next.", minWords: 8, maxWords: 40 },
      expectedAnswer: {
        criteria: ["names the failure", "states a next step"],
        sampleAnswer: "The payment check failed, so I will rerun it and update the client.",
      },
      cardRubric: { dimensions: ["task-achievement", "clarity"], notes: "Cover both points." },
      answer: { text: "The payment check failed, so I will rerun it and update the client tomorrow." },
      skillSlugs: ["writing"],
      objectives: [],
      goalCategories: ["GENERAL"],
    });

    expect(result.evaluatorKind).toBe("LLM");
    expect(result.promptVersion).toBe("evaluation.short-answer.v1");
    expect(result.dimensionScores["task-achievement"]).toBeGreaterThan(0.5);
    expect(result.dimensionScores.pronunciation).toBeUndefined();
  });

  it("rejects invalid mock LLM output", async () => {
    await expect(
      evaluatePracticeAnswer({
        prisma: prismaStub,
        provider: new MockLLMProvider({
          fixtures: {
            "evaluation.short-answer.v1": { overallScore: "nope" },
          },
        }),
        userId: "user-1",
        cardType: "SHORT_ANSWER",
        languageName: "English",
        instructions: "Answer briefly.",
        scenario: null,
        content: { prompt: "What failed?" },
        expectedAnswer: { criteria: ["names the failure"] },
        cardRubric: null,
        answer: { text: "The payment check failed." },
        skillSlugs: ["writing"],
        objectives: [],
        goalCategories: [],
      }),
    ).rejects.toThrow();
  });
});
