import { z } from "zod";
import { diagnosticAnswerSchema } from "./diagnostic-item";

export const diagnosticLanguageSchema = z.object({
  languageId: z.string().min(1).optional(),
});

export const submitDiagnosticAnswerSchema = z.object({
  sessionId: z.string().min(1),
  attemptId: z.string().min(1),
  answer: diagnosticAnswerSchema,
});

export type SubmitDiagnosticAnswerInput = z.infer<typeof submitDiagnosticAnswerSchema>;
