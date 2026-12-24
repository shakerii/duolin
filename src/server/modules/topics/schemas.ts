import { z } from "zod";

export const topicPreferenceItemSchema = z.object({
  topicId: z.string().min(1),
  priority: z.number().int().min(0).max(100),
});

export const saveUserTopicsSchema = z.object({
  languageId: z.string().min(1),
  topics: z.array(topicPreferenceItemSchema).max(20),
});

export const createCustomTopicSchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().min(2).max(240),
});

export const listUserTopicsSchema = z
  .object({
    languageId: z.string().min(1).optional(),
    cursor: z.string().optional(),
    take: z.number().int().positive().max(100).optional(),
  })
  .optional();

export type SaveUserTopicsInput = z.infer<typeof saveUserTopicsSchema>;
export type CreateCustomTopicInput = z.infer<typeof createCustomTopicSchema>;
