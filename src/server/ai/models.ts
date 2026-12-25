import { getEnv } from "@/lib/env";

export const AI_OPERATIONS = {
  cardGeneration: "card-generation",
  cardQualityCheck: "card-quality-check",
  cardEmbedding: "card-embedding",
  answerEvaluation: "answer-evaluation",
  weaknessInterpretation: "weakness-interpretation",
  teachingExplanation: "teaching-explanation",
} as const;

export type AIOperation = (typeof AI_OPERATIONS)[keyof typeof AI_OPERATIONS];

export function getModelForOperation(operation: AIOperation): string {
  const env = getEnv();
  if (operation === AI_OPERATIONS.cardEmbedding) {
    return env.OPENAI_EMBEDDING_MODEL;
  }
  return env.OPENAI_MODEL;
}

const COST_PER_MILLION: Record<string, { input: number; output: number }> = {
  "gpt-4.1-mini": { input: 0.4, output: 1.6 },
  "gpt-4.1": { input: 2, output: 8 },
  "text-embedding-3-small": { input: 0.02, output: 0 },
  "mock-text": { input: 0, output: 0 },
  "mock-structured": { input: 0, output: 0 },
  "mock-embedding": { input: 0, output: 0 },
};

export function estimateCostUsd(input: {
  provider: string;
  model: string;
  inputTokens?: number;
  outputTokens?: number;
}): number {
  if (input.provider === "mock") {
    return 0;
  }

  const rates = COST_PER_MILLION[input.model] ?? { input: 1, output: 3 };
  const inputTokens = input.inputTokens ?? 0;
  const outputTokens = input.outputTokens ?? 0;
  return (inputTokens * rates.input + outputTokens * rates.output) / 1_000_000;
}
