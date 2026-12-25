import { describe, expect, it } from "vitest";
import { SHORT_ANSWER_EVALUATION_PROMPT } from "@/server/ai/prompts/evaluation/short-answer.v1";
import { TEACHING_EXPLANATION_PROMPT } from "@/server/ai/prompts/teaching/explain.v1";
import { teachingExplanationSchema } from "@/server/ai/schemas/teaching";
import { coerceTeachingOutput } from "./coerce";
import { scoreTeachingPractice } from "./practice";
import { assertTeachingExplanationQuality } from "./quality";

const validExplanation = {
  title: "Past simple for finished actions",
  simpleExplanation: "Use a past form when the action finished yesterday.",
  detailedExplanation: "The time marker yesterday places the action in the past, so the verb needs a past form.",
  whyProblematic: "The submitted form does not match the time marker.",
  correctedVersion: "Yesterday the team sent the incident report.",
  comparison: "The incorrect form is present. The corrected form is past.",
  examples: ["Yesterday the team sent the incident report."],
  commonMistakes: ["Leaving the verb in the present after yesterday."],
  whenUsed: "Use this when a finished time marker is present.",
  practice: {
    prompt: "Write one sentence with yesterday and a past verb.",
    expectedAnswer: "Yesterday the team sent the incident report.",
    acceptedAnswers: ["Yesterday the team sent the incident report."],
  },
};

describe("teaching prompt isolation", () => {
  it("keeps teaching and evaluation on separate prompts", () => {
    expect(TEACHING_EXPLANATION_PROMPT.promptId).toBe("teaching.explain.v1");
    expect(SHORT_ANSWER_EVALUATION_PROMPT.promptId).toBe("evaluation.short-answer.v1");
    expect(TEACHING_EXPLANATION_PROMPT.system).not.toBe(SHORT_ANSWER_EVALUATION_PROMPT.system);
    expect(TEACHING_EXPLANATION_PROMPT.system).toContain("Do not re-score the original answer");
    expect(SHORT_ANSWER_EVALUATION_PROMPT.system).toContain("Do not teach a full lesson");
    expect(SHORT_ANSWER_EVALUATION_PROMPT.system).not.toContain("practice.acceptedAnswers");
  });
});

describe("teaching explanation schema", () => {
  it("accepts a complete structured explanation", () => {
    const parsed = teachingExplanationSchema.parse(validExplanation);
    expect(parsed.practice.acceptedAnswers).toHaveLength(1);
  });

  it("rejects an explanation that omits the practice check", () => {
    expect(() =>
      teachingExplanationSchema.parse({
        ...validExplanation,
        practice: { prompt: "Try again." },
      }),
    ).toThrow();
  });

  it("coerces drifted list fields before validation", () => {
    const parsed = teachingExplanationSchema.parse(
      coerceTeachingOutput({
        ...validExplanation,
        examples: "Yesterday the team sent the incident report.",
        commonMistakes: "Leaving the verb in the present after yesterday.",
        practice: {
          prompt: "Write one sentence with yesterday and a past verb.",
          expectedAnswer: "Yesterday the team sent the incident report.",
          acceptedAnswers: "Yesterday the team sent the incident report.",
        },
      }),
    );
    expect(parsed.examples).toEqual(["Yesterday the team sent the incident report."]);
    expect(parsed.practice.acceptedAnswers).toEqual(["Yesterday the team sent the incident report."]);
  });
});

describe("teaching practice scoring", () => {
  it("marks an accepted concept check as understood", () => {
    const result = scoreTeachingPractice({
      answer: "Yesterday the team sent the incident report.",
      expectedAnswer: "Yesterday the team sent the incident report.",
      acceptedAnswers: ["Yesterday the team sent the incident report."],
    });
    expect(result.understood).toBe(true);
    expect(result.score).toBe(1);
  });
});

describe("teaching explanation quality", () => {
  it("rejects a practice prompt that includes the expected answer", () => {
    expect(() =>
      assertTeachingExplanationQuality({
        ...validExplanation,
        practice: {
          prompt: "Why yesterday? Yesterday the team sent the incident report.",
          expectedAnswer: "Yesterday the team sent the incident report.",
          acceptedAnswers: ["Yesterday the team sent the incident report."],
        },
      }),
    ).toThrow(/must not include the expected answer/);
  });
});
