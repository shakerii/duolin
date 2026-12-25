import { z } from "zod";

export const weaknessStatusSchema = z.enum([
  "SUSPECTED",
  "CONFIRMED",
  "IMPROVING",
  "RESOLVED",
  "REASSESSMENT_REQUIRED",
]);

export const listWeaknessesSchema = z.object({
  languageId: z.string().min(1),
  status: weaknessStatusSchema.optional(),
  cursor: z.string().optional(),
  take: z.number().int().positive().max(100).optional(),
});

export const weaknessIdSchema = z.object({
  hypothesisId: z.string().min(1),
  cursor: z.string().optional(),
  take: z.number().int().positive().max(100).optional(),
});

export const interpretWeaknessSchema = z.object({
  hypothesisId: z.string().min(1),
});
