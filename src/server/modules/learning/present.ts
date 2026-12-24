import type { CardType, Prisma } from "@/generated/prisma/client";
import {
  fillInTheBlankContentSchema,
  multipleChoiceContentSchema,
  parseCardPayload,
  shortAnswerContentSchema,
} from "@/server/modules/content/card-types";

export type PublicPracticeContent =
  | {
      prompt: string;
      passage?: string;
      options: { id: string; text: string }[];
    }
  | {
      prompt: string;
      textWithBlanks: string;
      blanks: { id: string }[];
    }
  | {
      prompt: string;
      minWords?: number;
      maxWords?: number;
    };

export function toPublicPracticeContent(cardType: CardType, content: unknown, expectedAnswer: unknown): PublicPracticeContent {
  parseCardPayload(cardType, content, expectedAnswer);

  if (cardType === "MULTIPLE_CHOICE") {
    const parsed = multipleChoiceContentSchema.parse(content);
    return {
      prompt: parsed.prompt,
      passage: parsed.passage,
      options: parsed.options,
    };
  }

  if (cardType === "FILL_IN_THE_BLANK") {
    const parsed = fillInTheBlankContentSchema.parse(content);
    return {
      prompt: parsed.prompt,
      textWithBlanks: parsed.textWithBlanks,
      blanks: parsed.blanks,
    };
  }

  if (cardType === "SHORT_ANSWER") {
    const parsed = shortAnswerContentSchema.parse(content);
    return {
      prompt: parsed.prompt,
      minWords: parsed.minWords,
      maxWords: parsed.maxWords,
    };
  }

  throw new Error(`Card type ${cardType} cannot be presented for practice yet.`);
}

export const practiceCardInclude = {
  language: { select: { id: true, code: true, name: true, direction: true } },
  cardSkills: { include: { skill: { select: { id: true, slug: true, name: true } } } },
  cardTopics: { include: { topic: { select: { id: true, slug: true, name: true } } } },
  cardObjectives: { include: { objective: { select: { id: true, slug: true, title: true } } } },
} satisfies Prisma.CardInclude;
