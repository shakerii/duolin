import type { CardType } from "@/generated/prisma/client";
import { contentHash } from "@/server/modules/catalog/content-hash";
import { normalizeText, normalizeUnknown } from "./normalize";

export function cardContentHash(input: {
  languageCode: string;
  cardType: CardType;
  instructions: string;
  scenario?: string | null;
  context?: string | null;
  content: unknown;
  expectedAnswer: unknown;
}): string {
  return contentHash({
    languageCode: input.languageCode,
    cardType: input.cardType,
    instructions: normalizeText(input.instructions),
    scenario: input.scenario ? normalizeText(input.scenario) : null,
    context: input.context ? normalizeText(input.context) : null,
    content: normalizeUnknown(input.content),
    expectedAnswer: normalizeUnknown(input.expectedAnswer),
  });
}

export function cardEmbeddingText(input: {
  languageCode: string;
  cardType: CardType;
  scenario?: string | null;
  instructions: string;
  content: unknown;
  expectedAnswer: unknown;
  objectiveTitles: string[];
}): string {
  return [
    input.languageCode,
    input.cardType,
    input.scenario ?? "",
    input.instructions,
    JSON.stringify(input.content),
    JSON.stringify(input.expectedAnswer),
    input.objectiveTitles.join(" | "),
  ].join("\n");
}
