import type { PrismaClient } from "@/generated/prisma/client";
import { contentHash } from "@/server/modules/catalog/content-hash";
import { estimateCostUsd } from "./models";
import type { VersionedPrompt } from "./prompts/card-generation";

export async function persistPromptVersion(
  prisma: PrismaClient,
  prompt: VersionedPrompt,
): Promise<void> {
  const hash = contentHash(prompt.system);
  const existing = await prisma.promptVersion.findUnique({
    where: {
      promptId_version: { promptId: prompt.id, version: prompt.version },
    },
  });

  if (existing) {
    if (existing.contentHash !== hash) {
      throw new Error(
        `Prompt ${prompt.id} v${prompt.version} changed without a version bump.`,
      );
    }
    return;
  }

  await prisma.promptVersion.create({
    data: {
      promptId: prompt.id,
      version: prompt.version,
      content: prompt.system,
      contentHash: hash,
    },
  });
}

export async function recordAIUsage(
  prisma: PrismaClient,
  input: {
    userId?: string | null;
    operation: string;
    provider: string;
    model: string;
    promptId?: string;
    promptVersion?: string;
    inputTokens?: number;
    outputTokens?: number;
    latencyMs: number;
    retryCount?: number;
    validationPassed: boolean;
    validationError?: string | null;
  },
): Promise<void> {
  await prisma.aIUsage.create({
    data: {
      userId: input.userId ?? null,
      operation: input.operation,
      provider: input.provider,
      model: input.model,
      promptId: input.promptId,
      promptVersion: input.promptVersion,
      inputTokens: input.inputTokens ?? 0,
      outputTokens: input.outputTokens ?? 0,
      costUsd: estimateCostUsd({
        provider: input.provider,
        model: input.model,
        inputTokens: input.inputTokens,
        outputTokens: input.outputTokens,
      }),
      latencyMs: input.latencyMs,
      retryCount: input.retryCount ?? 0,
      validationPassed: input.validationPassed,
      validationError: input.validationError ?? null,
    },
  });
}
