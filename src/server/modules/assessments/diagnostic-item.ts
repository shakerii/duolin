import { z } from "zod";

export const DIAGNOSTIC_CARD_TAG = "diagnostic";
export const DIAGNOSTIC_ITEM_LIMIT = 8;
export const DIAGNOSTIC_TOP_LEVEL_SKILLS = ["speaking", "writing", "reading", "listening"] as const;

export type DiagnosticTopLevelSkill = (typeof DIAGNOSTIC_TOP_LEVEL_SKILLS)[number];

export const diagnosticOptionSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
});

export const diagnosticItemContentSchema = z.object({
  prompt: z.string().min(1),
  passage: z.string().min(1).optional(),
  transcript: z.string().min(1).optional(),
  options: z.array(diagnosticOptionSchema).min(2).optional(),
  minWords: z.number().int().positive().optional(),
  maxWords: z.number().int().positive().optional(),
});

export const diagnosticExpectedAnswerSchema = z.object({
  correctOptionId: z.string().min(1).optional(),
  acceptedAnswers: z.array(z.string().min(1)).optional(),
  keywords: z.array(z.string().min(1)).optional(),
  minWords: z.number().int().positive().optional(),
});

export type DiagnosticItemContent = z.infer<typeof diagnosticItemContentSchema>;
export type DiagnosticExpectedAnswer = z.infer<typeof diagnosticExpectedAnswerSchema>;

export const diagnosticAnswerSchema = z.union([
  z.object({ optionId: z.string().min(1) }),
  z.object({ text: z.string().trim().min(1).max(4000) }),
]);

export type DiagnosticAnswer = z.infer<typeof diagnosticAnswerSchema>;

export function isClosedDiagnosticItem(content: DiagnosticItemContent): boolean {
  return Boolean(content.options && content.options.length > 0);
}
