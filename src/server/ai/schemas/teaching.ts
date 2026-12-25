import { z } from "zod";

const shortText = z.string().trim().min(1).max(500);
const exampleText = z.string().trim().min(1).max(240);

export const teachingExplanationSchema = z.object({
  title: z.string().trim().min(1).max(80),
  simpleExplanation: z.string().trim().min(1).max(600),
  detailedExplanation: z.string().trim().min(1).max(1200),
  whyProblematic: z.string().trim().min(1).max(400),
  correctedVersion: z.string().trim().min(1).max(400),
  comparison: z.string().trim().min(1).max(500),
  examples: z.array(exampleText).min(1).max(6),
  commonMistakes: z.array(shortText).min(1).max(4),
  whenUsed: z.string().trim().min(1).max(300),
  practice: z.object({
    prompt: z.string().trim().min(1).max(300),
    expectedAnswer: z.string().trim().min(1).max(240),
    acceptedAnswers: z.array(z.string().trim().min(1).max(240)).min(1).max(8),
  }),
});

export type TeachingExplanationPayload = z.infer<typeof teachingExplanationSchema>;
