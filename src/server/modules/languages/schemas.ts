import { z } from "zod";

export const languagePreferenceSchema = z.object({
  nativeLanguageId: z.string().min(1),
  explanationLanguageId: z.string().min(1),
  interfaceLanguageId: z.string().min(1),
  targetLanguageIds: z.array(z.string().min(1)).min(1).max(5),
  primaryTargetLanguageId: z.string().min(1),
  preferredDialect: z.string().trim().max(40).optional(),
});

export type LanguagePreferenceInput = z.infer<typeof languagePreferenceSchema>;
