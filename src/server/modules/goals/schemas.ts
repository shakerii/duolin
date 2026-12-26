import { z } from "zod";

export const saveUserGoalsSchema = z.object({
  languageId: z.string().min(1),
  goalIds: z.array(z.string().min(1)).min(1).max(8),
});

export const customRubricSchema = z.object({
  dimensions: z.array(z.string().trim().min(2).max(40)).min(1).max(8),
  notes: z.string().trim().min(2).max(240),
});

export const createCustomGoalSchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().min(2).max(240),
  skillSlugs: z.array(z.string().min(1)).max(8).optional(),
  rubric: customRubricSchema.optional(),
});

export const saveCustomRubricSchema = z.object({
  goalId: z.string().min(1),
  rubric: customRubricSchema,
});

export const updateUserGoalSchema = z.object({
  userGoalId: z.string().min(1),
  targetDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional(),
  notes: z.string().trim().max(240).nullable().optional(),
});

export const goalDashboardSchema = z
  .object({
    languageId: z.string().min(1).optional(),
  })
  .optional();

export const listUserGoalsSchema = z
  .object({
    languageId: z.string().min(1).optional(),
    cursor: z.string().optional(),
    take: z.number().int().positive().max(100).optional(),
  })
  .optional();

export type SaveUserGoalsInput = z.infer<typeof saveUserGoalsSchema>;
export type CreateCustomGoalInput = z.infer<typeof createCustomGoalSchema>;
export type SaveCustomRubricInput = z.infer<typeof saveCustomRubricSchema>;
export type UpdateUserGoalInput = z.infer<typeof updateUserGoalSchema>;
