import { z } from "zod";

export const weaknessInterpretationSchema = z.object({
  interpretation: z.string().trim().min(1).max(800),
  learnerFacingReason: z.string().trim().min(1).max(400),
  caution: z.string().trim().min(1).max(240),
});

export type WeaknessInterpretation = z.infer<typeof weaknessInterpretationSchema>;
