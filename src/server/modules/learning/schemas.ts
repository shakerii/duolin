import { z } from "zod";

export const startPracticeSchema = z.object({
  languageId: z.string().min(1).optional(),
  cardId: z.string().min(1).optional(),
});

export type StartPracticeInput = z.infer<typeof startPracticeSchema>;

export const practiceAttemptIdSchema = z.object({
  attemptId: z.string().min(1),
});

export const submitPracticeAnswerSchema = z.object({
  attemptId: z.string().min(1),
  answer: z.unknown(),
});

export type SubmitPracticeAnswerInput = z.infer<typeof submitPracticeAnswerSchema>;
