import { describe, expect, it } from "vitest";
import { parseCardPayload, parseLearnerAnswer } from "./card-types";
import { coerceGeneratedCard } from "./coerce-generated";
import { cardContentHash } from "./hash";
import { runDeterministicQualityChecks } from "./quality";

describe("card type registry", () => {
  it("accepts a valid multiple-choice payload", () => {
    const parsed = parseCardPayload(
      "MULTIPLE_CHOICE",
      {
        prompt: "Where does the train leave from?",
        options: [
          { id: "a", text: "Platform 2" },
          { id: "b", text: "Platform 4" },
          { id: "c", text: "Platform 12" },
        ],
      },
      { correctOptionId: "b" },
    );

    expect(parsed.expectedAnswer).toEqual({ correctOptionId: "b" });
  });

  it("parses a learner answer for a practiceable card type", () => {
    expect(parseLearnerAnswer("MULTIPLE_CHOICE", { optionId: "b" })).toEqual({ optionId: "b" });
    expect(() => parseLearnerAnswer("MULTIPLE_CHOICE", { text: "nope" })).toThrow();
  });

  it("coerces multiple-choice options returned as an object map", () => {
    const coerced = coerceGeneratedCard("MULTIPLE_CHOICE", {
      scenario: "A short exchange.",
      context: "Workplace.",
      register: "neutral",
      instructions: "Choose the best answer.",
      difficulty: 4,
      explanation: "The first option is correct.",
      tags: [],
      content: {
        prompt: "Why was the delivery delayed?",
        options: {
          a: "The supplier missed the shipping window.",
          b: "The office was closed.",
          c: "The invoice was paid twice.",
        },
      },
      expectedAnswer: { correctAnswer: "a" },
      rubric: { dimensions: ["accuracy"], notes: "Match the prompt." },
    }) as {
      content: { options: Array<{ id: string; text: string }> };
      expectedAnswer: { correctOptionId: string };
    };

    expect(coerced.content.options).toHaveLength(3);
    expect(coerced.expectedAnswer.correctOptionId).toBe("a");
  });

  it("coerces fill-in-the-blank answers returned as an object map", () => {
    const coerced = coerceGeneratedCard("FILL_IN_THE_BLANK", {
      content: {
        prompt: "Complete the request.",
        textWithBlanks: "Could I {{blank1}} the menu?",
        blanks: [{ id: "blank1" }],
      },
      expectedAnswer: {
        blanks: { blank1: ["have", "see"] },
      },
    }) as {
      expectedAnswer: { blanks: Array<{ id: string; acceptedAnswers: string[] }> };
    };

    expect(coerced.expectedAnswer.blanks).toEqual([
      { id: "blank1", acceptedAnswers: ["have", "see"] },
    ]);
  });

  it("rejects a fill-in-the-blank card with no accepted answers", () => {
    expect(() =>
      parseCardPayload(
        "FILL_IN_THE_BLANK",
        {
          prompt: "Complete the sentence.",
          textWithBlanks: "They {{blank1}} yesterday.",
          blanks: [{ id: "blank1" }],
        },
        { blanks: [{ id: "blank1", acceptedAnswers: [] }] },
      ),
    ).toThrow();
  });
});

describe("card hashing and quality", () => {
  it("hashes normalized equivalent cards to the same value", () => {
    const left = cardContentHash({
      languageCode: "en",
      cardType: "SHORT_ANSWER",
      instructions: "Answer in one sentence.",
      scenario: "A colleague asks for an update.",
      content: { prompt: "What failed?" },
      expectedAnswer: { criteria: ["names the failure"] },
    });
    const right = cardContentHash({
      languageCode: "en",
      cardType: "SHORT_ANSWER",
      instructions: "Answer in one   sentence!",
      scenario: "A colleague asks for an update.",
      content: { prompt: "What failed?" },
      expectedAnswer: { criteria: ["names the failure"] },
    });

    expect(left).toBe(right);
  });

  it("rejects a multiple-choice card whose answer does not match an option", () => {
    const issues = runDeterministicQualityChecks({
      cardType: "MULTIPLE_CHOICE",
      difficulty: 4,
      instructions: "Choose the best answer.",
      explanation: "The second option is supported by the prompt.",
      rubric: { dimensions: ["accuracy"], notes: "Match the prompt." },
      content: {
        prompt: "Where does the train leave from?",
        options: [
          { id: "a", text: "Platform 2" },
          { id: "b", text: "Platform 4" },
          { id: "c", text: "The ticket office" },
        ],
      },
      expectedAnswer: { correctOptionId: "z" },
    });

    expect(issues.some((issue) => issue.includes("correctOptionId"))).toBe(true);
  });
});
