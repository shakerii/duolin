import { z } from "zod";

export const reviewLanguageSchema = z.object({
  languageId: z.string().min(1).optional(),
  cursor: z.string().min(1).optional(),
  take: z.number().int().min(1).max(100).optional(),
});

export const reviewCardIdSchema = z.object({
  cardId: z.string().min(1),
});

export const setReviewSuspendedSchema = z.object({
  cardId: z.string().min(1),
  suspended: z.boolean(),
});

export type ReviewLanguageInput = z.infer<typeof reviewLanguageSchema>;
export type SetReviewSuspendedInput = z.infer<typeof setReviewSuspendedSchema>;
