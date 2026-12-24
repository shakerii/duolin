import { z } from "zod";

export const generatedCardEnvelopeSchema = z.object({
  scenario: z.string().trim().min(1).max(500),
  context: z.string().trim().min(1).max(500),
  register: z.string().trim().min(1).max(80),
  instructions: z.string().trim().min(1).max(500),
  difficulty: z.number().int().min(0).max(10),
  explanation: z.string().trim().min(1).max(1000),
  tags: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
  content: z.unknown(),
  expectedAnswer: z.unknown(),
  rubric: z
    .object({
      dimensions: z.array(z.string().trim().min(1)).min(1),
      notes: z.string().trim().min(1),
    })
    .passthrough(),
});

export type GeneratedCardEnvelope = z.infer<typeof generatedCardEnvelopeSchema>;

export const cardQualityCheckSchema = z.object({
  approved: z.boolean(),
  issues: z.array(z.string()),
  languageOk: z.boolean(),
  answerConsistent: z.boolean(),
  difficultyAligned: z.boolean(),
  objectiveAligned: z.boolean(),
});

export type CardQualityCheck = z.infer<typeof cardQualityCheckSchema>;
