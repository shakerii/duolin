import { z } from "zod";

export const recommendationLanguageSchema = z.object({
  languageId: z.string().min(1).optional(),
});

export type RecommendationLanguageInput = z.infer<typeof recommendationLanguageSchema>;
