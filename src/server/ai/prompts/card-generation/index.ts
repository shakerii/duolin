import type { CardType } from "@/generated/prisma/client";
import { FILL_IN_THE_BLANK_PROMPT } from "./fill-in-the-blank.v1";
import { MULTIPLE_CHOICE_PROMPT } from "./multiple-choice.v1";
import { CARD_QUALITY_CHECK_PROMPT } from "./quality-check.v1";
import { SHORT_ANSWER_PROMPT } from "./short-answer.v1";

export type VersionedPrompt = {
  id: string;
  version: number;
  promptId: string;
  system: string;
};

const GENERATION_PROMPTS: Partial<Record<CardType, VersionedPrompt>> = {
  MULTIPLE_CHOICE: MULTIPLE_CHOICE_PROMPT,
  FILL_IN_THE_BLANK: FILL_IN_THE_BLANK_PROMPT,
  SHORT_ANSWER: SHORT_ANSWER_PROMPT,
};

export function getCardGenerationPrompt(cardType: CardType): VersionedPrompt {
  const prompt = GENERATION_PROMPTS[cardType];
  if (!prompt) {
    throw new Error(`No generation prompt is registered for ${cardType}.`);
  }
  return prompt;
}

export function getCardQualityCheckPrompt(): VersionedPrompt {
  return CARD_QUALITY_CHECK_PROMPT;
}

export function promptVersionLabel(prompt: VersionedPrompt): string {
  return `${prompt.id}.v${prompt.version}`;
}
