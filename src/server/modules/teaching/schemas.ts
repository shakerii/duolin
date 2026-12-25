import { z } from "zod";

export const teachingModeSchema = z.enum([
  "SIMPLE",
  "DETAILED",
  "MORE_EXAMPLES",
  "PRACTICE",
  "PREFERRED_LANGUAGE",
  "ORIGINAL_LANGUAGE",
]);

export type TeachingModeInput = z.infer<typeof teachingModeSchema>;

export const requestTeachingSchema = z.object({
  attemptId: z.string().min(1),
  mode: teachingModeSchema.default("SIMPLE"),
});

export type RequestTeachingInput = z.infer<typeof requestTeachingSchema>;

export const submitTeachingPracticeSchema = z.object({
  attemptId: z.string().min(1),
  answer: z.string().trim().min(1).max(400),
});

export type SubmitTeachingPracticeInput = z.infer<typeof submitTeachingPracticeSchema>;
