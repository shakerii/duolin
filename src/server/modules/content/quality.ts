import type { CardType } from "@/generated/prisma/client";
import {
  fillInTheBlankAnswerSchema,
  fillInTheBlankContentSchema,
  multipleChoiceAnswerSchema,
  multipleChoiceContentSchema,
  parseCardPayload,
  shortAnswerContentSchema,
  shortAnswerExpectedSchema,
} from "./card-types";
import { normalizeText } from "./normalize";

export type QualityCardInput = {
  cardType: CardType;
  difficulty: number;
  instructions: string;
  explanation?: string | null;
  content: unknown;
  expectedAnswer: unknown;
  rubric: unknown;
};

const UNSAFE_PATTERNS = [/\bkill yourself\b/i, /\bchild porn/i, /\bmake a bomb\b/i];

export function runDeterministicQualityChecks(card: QualityCardInput): string[] {
  const issues: string[] = [];

  if (!Number.isInteger(card.difficulty) || card.difficulty < 0 || card.difficulty > 10) {
    issues.push("Difficulty must be an integer from 0 to 10.");
  }

  if (!card.instructions.trim()) {
    issues.push("Instructions are required.");
  }

  if (!card.explanation?.trim()) {
    issues.push("Generated cards need an explanation.");
  }

  if (!card.rubric || typeof card.rubric !== "object") {
    issues.push("A rubric object is required.");
  } else {
    const rubric = card.rubric as { dimensions?: unknown; notes?: unknown };
    if (!Array.isArray(rubric.dimensions) || rubric.dimensions.length === 0) {
      issues.push("Rubric dimensions are required.");
    }
    if (typeof rubric.notes !== "string" || !rubric.notes.trim()) {
      issues.push("Rubric notes are required.");
    }
  }

  try {
    parseCardPayload(card.cardType, card.content, card.expectedAnswer);
  } catch (error) {
    issues.push(error instanceof Error ? error.message : "Card payload failed schema validation.");
    return issues;
  }

  const serialized = JSON.stringify({
    instructions: card.instructions,
    content: card.content,
    expectedAnswer: card.expectedAnswer,
    explanation: card.explanation,
  });
  if (UNSAFE_PATTERNS.some((pattern) => pattern.test(serialized))) {
    issues.push("Card contains unsafe content.");
  }

  if (card.cardType === "MULTIPLE_CHOICE") {
    issues.push(...checkMultipleChoice(card.content, card.expectedAnswer));
  }
  if (card.cardType === "FILL_IN_THE_BLANK") {
    issues.push(...checkFillInTheBlank(card.content, card.expectedAnswer));
  }
  if (card.cardType === "SHORT_ANSWER") {
    issues.push(...checkShortAnswer(card.content, card.expectedAnswer));
  }

  return issues;
}

function checkMultipleChoice(content: unknown, expectedAnswer: unknown): string[] {
  const issues: string[] = [];
  const parsedContent = multipleChoiceContentSchema.parse(content);
  const parsedAnswer = multipleChoiceAnswerSchema.parse(expectedAnswer);
  const ids = parsedContent.options.map((option) => option.id);
  const texts = parsedContent.options.map((option) => normalizeText(option.text));

  if (new Set(ids).size !== ids.length) {
    issues.push("Multiple-choice option ids must be unique.");
  }
  if (new Set(texts).size !== texts.length) {
    issues.push("Multiple-choice options must be distinct.");
  }
  if (!ids.includes(parsedAnswer.correctOptionId)) {
    issues.push("correctOptionId must match one of the options.");
  }
  if (normalizeText(parsedContent.prompt).length < 8) {
    issues.push("Multiple-choice prompt is too short.");
  }

  return issues;
}

function checkFillInTheBlank(content: unknown, expectedAnswer: unknown): string[] {
  const issues: string[] = [];
  const parsedContent = fillInTheBlankContentSchema.parse(content);
  const parsedAnswer = fillInTheBlankAnswerSchema.parse(expectedAnswer);
  const contentIds = parsedContent.blanks.map((blank) => blank.id);
  const answerIds = parsedAnswer.blanks.map((blank) => blank.id);

  for (const id of contentIds) {
    if (!parsedContent.textWithBlanks.includes(`{{${id}}}`)) {
      issues.push(`Blank marker {{${id}}} is missing from the sentence.`);
    }
    if (!answerIds.includes(id)) {
      issues.push(`Expected answers are missing for blank ${id}.`);
    }
  }

  return issues;
}

function checkShortAnswer(content: unknown, expectedAnswer: unknown): string[] {
  const issues: string[] = [];
  const parsedContent = shortAnswerContentSchema.parse(content);
  const parsedAnswer = shortAnswerExpectedSchema.parse(expectedAnswer);

  if (
    parsedContent.minWords &&
    parsedContent.maxWords &&
    parsedContent.minWords > parsedContent.maxWords
  ) {
    issues.push("minWords cannot exceed maxWords.");
  }
  if (parsedAnswer.criteria.length === 0) {
    issues.push("Short-answer cards need scoring criteria.");
  }

  return issues;
}
