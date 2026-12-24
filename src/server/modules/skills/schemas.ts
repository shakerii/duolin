import { z } from "zod";

export const listObjectivesSchema = z.object({
  languageCode: z.string().min(1).max(8).optional(),
  skillId: z.string().min(1).optional(),
});

export const listLearnerSkillStatesSchema = z.object({
  languageId: z.string().min(1),
  cursor: z.string().optional(),
  take: z.number().int().positive().max(100).optional(),
});
