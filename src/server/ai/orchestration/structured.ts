import type { PrismaClient } from "@/generated/prisma/client";
import type { LLMProvider } from "@/server/ai/providers/types";
import { persistPromptVersion, recordAIUsage } from "@/server/ai/usage";
import { promptVersionLabel, type VersionedPrompt } from "@/server/ai/prompts/types";

export type StructuredOperationResult<T> = {
  data: T;
  provider: string;
  model: string;
};

export async function generateStructuredOperation<T>(input: {
  prisma: PrismaClient;
  provider: LLMProvider;
  userId?: string | null;
  operation: string;
  prompt: VersionedPrompt;
  userPrompt: string;
  model?: string;
  schemaName: string;
  parse: (value: unknown) => T;
}): Promise<StructuredOperationResult<T>> {
  await persistPromptVersion(input.prisma, input.prompt);

  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const started = Date.now();
    try {
      const result = await input.provider.generateStructured({
        system: input.prompt.system,
        prompt: input.userPrompt,
        model: input.model,
        schemaName: input.schemaName,
        parse: input.parse,
      });

      await recordAIUsage(input.prisma, {
        userId: input.userId,
        operation: input.operation,
        provider: result.provider,
        model: result.model,
        promptId: input.prompt.id,
        promptVersion: promptVersionLabel(input.prompt),
        inputTokens: result.inputTokens,
        outputTokens: result.outputTokens,
        latencyMs: Date.now() - started,
        retryCount: attempt,
        validationPassed: true,
      });

      return {
        data: result.data,
        provider: result.provider,
        model: result.model,
      };
    } catch (error) {
      lastError = error;
      await recordAIUsage(input.prisma, {
        userId: input.userId,
        operation: input.operation,
        provider: input.provider.id,
        model: input.model ?? "unknown",
        promptId: input.prompt.id,
        promptVersion: promptVersionLabel(input.prompt),
        latencyMs: Date.now() - started,
        retryCount: attempt,
        validationPassed: false,
        validationError: error instanceof Error ? error.message : "Structured generation failed.",
      });
    }
  }

  throw lastError instanceof Error ? lastError : new Error("Structured generation failed.");
}

export async function generateEmbeddingOperation(input: {
  prisma: PrismaClient;
  provider: LLMProvider;
  userId?: string | null;
  text: string;
  model?: string;
}): Promise<{ embedding: number[]; model: string; provider: string }> {
  const started = Date.now();
  try {
    const result = await input.provider.generateEmbedding({
      input: input.text,
      model: input.model,
    });
    await recordAIUsage(input.prisma, {
      userId: input.userId,
      operation: "card-embedding",
      provider: result.provider,
      model: result.model,
      inputTokens: result.inputTokens,
      latencyMs: Date.now() - started,
      validationPassed: true,
    });
    return result;
  } catch (error) {
    await recordAIUsage(input.prisma, {
      userId: input.userId,
      operation: "card-embedding",
      provider: input.provider.id,
      model: input.model ?? "unknown",
      latencyMs: Date.now() - started,
      validationPassed: false,
      validationError: error instanceof Error ? error.message : "Embedding failed.",
    });
    throw error;
  }
}
