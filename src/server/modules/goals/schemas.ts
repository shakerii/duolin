import { z } from "zod";

export const saveUserGoalsSchema = z.object({
  languageId: z.string().min(1),
  goalIds: z.array(z.string().min(1)).min(1).max(8),
});

export const createCustomGoalSchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().min(2).max(240),
});

export const listUserGoalsSchema = z
  .object({
    languageId: z.string().min(1).optional(),
    cursor: z.string().optional(),
    take: z.number().int().positive().max(100).optional(),
  })
  .optional();

export type SaveUserGoalsInput = z.infer<typeof saveUserGoalsSchema>;
export type CreateCustomGoalInput = z.infer<typeof createCustomGoalSchema>;
