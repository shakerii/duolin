import { z } from "zod";
import { CARD_TYPE_VALUES, GENERATEABLE_CARD_TYPES } from "./card-types";

export const cardTypeSchema = z.enum(CARD_TYPE_VALUES);
export const generateableCardTypeSchema = z.enum(GENERATEABLE_CARD_TYPES);

export const librarySearchSchema = z.object({
  languageId: z.string().min(1),
  cardType: cardTypeSchema.optional(),
  skillId: z.string().min(1).optional(),
  topicId: z.string().min(1).optional(),
  difficultyMin: z.number().int().min(0).max(10).optional(),
  difficultyMax: z.number().int().min(0).max(10).optional(),
  query: z.string().trim().max(120).optional(),
  cursor: z.string().min(1).optional(),
  take: z.number().int().min(1).max(100).optional(),
});

export type LibrarySearchInput = z.infer<typeof librarySearchSchema>;

export const cardIdSchema = z.object({
  cardId: z.string().min(1),
});

export const generationRequestSchema = z.object({
  languageId: z.string().min(1),
  cardType: generateableCardTypeSchema.default("MULTIPLE_CHOICE"),
  skillId: z.string().min(1).optional(),
  topicId: z.string().min(1).optional(),
  objectiveId: z.string().min(1).optional(),
  goalId: z.string().min(1).optional(),
  goalIds: z.array(z.string().min(1)).max(8).optional(),
  difficulty: z.number().int().min(0).max(10).default(4),
  batchSize: z.number().int().min(1).max(3).optional(),
});

export type GenerationRequestInput = z.infer<typeof generationRequestSchema>;

export const generationJobIdSchema = z.object({
  jobId: z.string().min(1),
});

export const findOrGenerateSchema = generationRequestSchema.extend({
  minCandidates: z.number().int().min(1).max(10).default(1),
});

export type FindOrGenerateInput = z.infer<typeof findOrGenerateSchema>;
