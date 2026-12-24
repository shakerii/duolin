import { z } from "zod";

const scoreSchema = z.number().min(0).max(1);

export const evaluationResultSchema = z.object({
  overallScore: scoreSchema,
  dimensionScores: z.record(z.string().min(1), scoreSchema),
  dimensionConfidence: z.record(z.string().min(1), scoreSchema),
  supportingEvidence: z.array(z.string().trim().min(1).max(400)).max(12),
  detectedErrors: z.array(z.string().trim().min(1).max(400)).max(12),
  suggestedCorrections: z.array(z.string().trim().min(1).max(400)).max(12),
  positiveObservations: z.array(z.string().trim().min(1).max(400)).max(12),
  learnerFeedback: z.string().trim().min(1).max(1200),
  suggestedNextObjectiveSlug: z.string().trim().min(1).max(80).optional(),
});

export type EvaluationResult = z.infer<typeof evaluationResultSchema>;
