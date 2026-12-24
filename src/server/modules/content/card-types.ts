import { z } from "zod";
import type { CardType } from "@/generated/prisma/client";

export const GENERATEABLE_CARD_TYPES = [
  "MULTIPLE_CHOICE",
  "FILL_IN_THE_BLANK",
  "SHORT_ANSWER",
] as const;

export type GenerateableCardType = (typeof GENERATEABLE_CARD_TYPES)[number];

export const CARD_TYPE_VALUES = [
  "MULTIPLE_CHOICE",
  "FILL_IN_THE_BLANK",
  "SHORT_ANSWER",
  "SENTENCE_CORRECTION",
  "SENTENCE_CONSTRUCTION",
  "TRANSLATION",
  "READING",
  "LISTENING",
  "WRITING",
  "SPEAKING",
  "PRONUNCIATION",
  "VOCABULARY",
  "SCENARIO_ROLEPLAY",
  "CONVERSATION_COMPLETION",
  "ERROR_IDENTIFICATION",
] as const satisfies readonly CardType[];

const optionSchema = z.object({
  id: z.string().trim().min(1).max(20),
  text: z.string().trim().min(1).max(300),
});

export const multipleChoiceContentSchema = z.object({
  prompt: z.string().trim().min(1).max(1000),
  passage: z.string().trim().min(1).max(4000).optional(),
  options: z.array(optionSchema).min(3).max(6),
});

export const multipleChoiceAnswerSchema = z.object({
  correctOptionId: z.string().trim().min(1),
});

export const fillInTheBlankContentSchema = z.object({
  prompt: z.string().trim().min(1).max(1000),
  textWithBlanks: z.string().trim().min(1).max(2000),
  blanks: z.array(z.object({ id: z.string().trim().min(1).max(40) })).min(1).max(6),
});

export const fillInTheBlankAnswerSchema = z.object({
  blanks: z
    .array(
      z.object({
        id: z.string().trim().min(1),
        acceptedAnswers: z.array(z.string().trim().min(1).max(120)).min(1).max(8),
      }),
    )
    .min(1)
    .max(6),
});

export const shortAnswerContentSchema = z.object({
  prompt: z.string().trim().min(1).max(2000),
  minWords: z.number().int().positive().max(400).optional(),
  maxWords: z.number().int().positive().max(800).optional(),
});

export const shortAnswerExpectedSchema = z.object({
  criteria: z.array(z.string().trim().min(1).max(200)).min(1).max(8),
  sampleAnswer: z.string().trim().min(1).max(2000).optional(),
  acceptedAnswers: z.array(z.string().trim().min(1)).max(8).optional(),
});

const promptContentSchema = z.object({
  prompt: z.string().trim().min(1),
  passage: z.string().optional(),
  transcript: z.string().optional(),
  options: z.array(optionSchema).optional(),
  minWords: z.number().int().positive().optional(),
  maxWords: z.number().int().positive().optional(),
});

const looseAnswerSchema = z.record(z.string(), z.unknown());

export type CardTypeDefinition = {
  cardType: CardType;
  generateable: boolean;
  contentSchema: z.ZodType;
  expectedAnswerSchema: z.ZodType;
};

const DEFINITIONS: Record<CardType, CardTypeDefinition> = {
  MULTIPLE_CHOICE: {
    cardType: "MULTIPLE_CHOICE",
    generateable: true,
    contentSchema: multipleChoiceContentSchema,
    expectedAnswerSchema: multipleChoiceAnswerSchema,
  },
  FILL_IN_THE_BLANK: {
    cardType: "FILL_IN_THE_BLANK",
    generateable: true,
    contentSchema: fillInTheBlankContentSchema,
    expectedAnswerSchema: fillInTheBlankAnswerSchema,
  },
  SHORT_ANSWER: {
    cardType: "SHORT_ANSWER",
    generateable: true,
    contentSchema: shortAnswerContentSchema,
    expectedAnswerSchema: shortAnswerExpectedSchema,
  },
  SENTENCE_CORRECTION: genericDefinition("SENTENCE_CORRECTION"),
  SENTENCE_CONSTRUCTION: genericDefinition("SENTENCE_CONSTRUCTION"),
  TRANSLATION: genericDefinition("TRANSLATION"),
  READING: {
    cardType: "READING",
    generateable: false,
    contentSchema: promptContentSchema,
    expectedAnswerSchema: looseAnswerSchema,
  },
  LISTENING: {
    cardType: "LISTENING",
    generateable: false,
    contentSchema: promptContentSchema,
    expectedAnswerSchema: looseAnswerSchema,
  },
  WRITING: {
    cardType: "WRITING",
    generateable: false,
    contentSchema: promptContentSchema,
    expectedAnswerSchema: looseAnswerSchema,
  },
  SPEAKING: {
    cardType: "SPEAKING",
    generateable: false,
    contentSchema: promptContentSchema,
    expectedAnswerSchema: looseAnswerSchema,
  },
  PRONUNCIATION: genericDefinition("PRONUNCIATION"),
  VOCABULARY: genericDefinition("VOCABULARY"),
  SCENARIO_ROLEPLAY: genericDefinition("SCENARIO_ROLEPLAY"),
  CONVERSATION_COMPLETION: genericDefinition("CONVERSATION_COMPLETION"),
  ERROR_IDENTIFICATION: genericDefinition("ERROR_IDENTIFICATION"),
};

function genericDefinition(cardType: CardType): CardTypeDefinition {
  return {
    cardType,
    generateable: false,
    contentSchema: promptContentSchema,
    expectedAnswerSchema: looseAnswerSchema,
  };
}

export function getCardTypeDefinition(cardType: CardType): CardTypeDefinition {
  return DEFINITIONS[cardType];
}

export function listCardTypeDefinitions(): CardTypeDefinition[] {
  return CARD_TYPE_VALUES.map((cardType) => DEFINITIONS[cardType]);
}

export function isGenerateableCardType(cardType: CardType): cardType is GenerateableCardType {
  return (GENERATEABLE_CARD_TYPES as readonly string[]).includes(cardType);
}

export function parseCardPayload(
  cardType: CardType,
  content: unknown,
  expectedAnswer: unknown,
): { content: unknown; expectedAnswer: unknown } {
  const definition = getCardTypeDefinition(cardType);
  return {
    content: definition.contentSchema.parse(content),
    expectedAnswer: definition.expectedAnswerSchema.parse(expectedAnswer),
  };
}
