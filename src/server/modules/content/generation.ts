import type { CardType, Prisma, PrismaClient } from "@/generated/prisma/client";
import { generateEmbeddingOperation, generateStructuredOperation } from "@/server/ai/orchestration/structured";
import { getModelForOperation, AI_OPERATIONS } from "@/server/ai/models";
import { getCardGenerationPrompt, getCardQualityCheckPrompt } from "@/server/ai/prompts/card-generation";
import { getLLMProvider } from "@/server/ai/providers/registry";
import type { LLMProvider } from "@/server/ai/providers/types";
import {
  cardQualityCheckSchema,
  generatedCardEnvelopeSchema,
  type GeneratedCardEnvelope,
} from "@/server/ai/schemas/card-generation";
import { withTransaction } from "@/server/db/transaction";
import { DomainError } from "@/server/modules/errors";
import { requireLearnerLanguage } from "./access";
import { isGenerateableCardType, parseCardPayload } from "./card-types";
import { coerceGeneratedCard } from "./coerce-generated";
import { findSemanticDuplicate } from "./embeddings";
import { buildCompactGenerationContext, formatGenerationUserPrompt } from "./generation-context";
import { cardContentHash, cardEmbeddingText } from "./hash";
import { findExactDuplicate, searchLibraryCards } from "./library";
import { runDeterministicQualityChecks } from "./quality";
import type { FindOrGenerateInput, GenerationRequestInput } from "./schemas";

export type GenerationDeps = {
  prisma: PrismaClient;
  provider?: LLMProvider;
};

type StoredGenerationRequest = GenerationRequestInput & {
  resultCardIds?: string[];
  reusedCardIds?: string[];
};

export async function findOrGenerateCards(
  userId: string,
  input: FindOrGenerateInput,
  deps: GenerationDeps,
) {
  const language = await requireLearnerLanguage(deps.prisma, userId, input.languageId);
  const library = await searchLibraryCards(deps.prisma, userId, {
    languageId: input.languageId,
    cardType: input.cardType,
    skillId: input.skillId,
    topicId: input.topicId,
    difficultyMin: Math.max(0, input.difficulty - 1),
    difficultyMax: Math.min(10, input.difficulty + 1),
    take: Math.max(input.minCandidates, 5),
  });

  if (library.items.length >= input.minCandidates) {
    return {
      source: "library" as const,
      cards: library.items,
      job: null,
    };
  }

  const batchSize = input.batchSize ?? Math.min(3, Math.max(1, input.minCandidates - library.items.length + 2));
  const job = await requestGeneration(userId, { ...input, batchSize }, deps);
  return {
    source: "generation" as const,
    cards: library.items,
    job,
    languageCode: language.code,
  };
}

export async function requestGeneration(
  userId: string,
  input: GenerationRequestInput,
  deps: GenerationDeps,
) {
  await requireLearnerLanguage(deps.prisma, userId, input.languageId);
  if (!isGenerateableCardType(input.cardType)) {
    throw new DomainError("VALIDATION", "That card type cannot be generated yet.");
  }

  const job = await deps.prisma.contentGenerationJob.create({
    data: {
      requestedByUserId: userId,
      languageId: input.languageId,
      cardType: input.cardType,
      status: "PENDING",
      request: {
        ...input,
        batchSize: input.batchSize ?? 1,
      } as Prisma.InputJsonValue,
    },
  });

  return {
    id: job.id,
    status: job.status,
    cardType: job.cardType,
    languageId: job.languageId,
  };
}

export async function getGenerationJob(userId: string, jobId: string, prisma: PrismaClient) {
  const job = await prisma.contentGenerationJob.findUnique({
    where: { id: jobId },
  });

  if (!job || job.requestedByUserId !== userId) {
    throw new DomainError("NOT_FOUND", "Generation job not found.");
  }

  const request = job.request as StoredGenerationRequest;
  return {
    id: job.id,
    status: job.status,
    error: job.error,
    resultCardId: job.resultCardId,
    resultCardIds: request.resultCardIds ?? (job.resultCardId ? [job.resultCardId] : []),
    reusedCardIds: request.reusedCardIds ?? [],
  };
}

export async function processContentGenerationJob(jobId: string, deps: GenerationDeps) {
  const prisma = deps.prisma;
  const provider = deps.provider ?? getLLMProvider();
  const job = await prisma.contentGenerationJob.findUnique({ where: { id: jobId } });
  if (!job) {
    throw new DomainError("NOT_FOUND", "Generation job not found.");
  }

  if (job.status === "SUCCEEDED" || job.status === "CANCELLED") {
    return job;
  }

  const claimed = await prisma.contentGenerationJob.updateMany({
    where: { id: jobId, status: { in: ["PENDING", "FAILED"] } },
    data: { status: "RUNNING", attemptCount: { increment: 1 }, error: null },
  });

  if (claimed.count === 0) {
    return prisma.contentGenerationJob.findUniqueOrThrow({ where: { id: jobId } });
  }

  const request = job.request as StoredGenerationRequest;
  const userId = job.requestedByUserId;
  if (!userId) {
    await failJob(prisma, jobId, "Generation job is missing a requesting user.");
    throw new DomainError("VALIDATION", "Generation job is missing a requesting user.");
  }

  try {
    const language = await requireLearnerLanguage(prisma, userId, job.languageId);
    const batchSize = Math.min(3, Math.max(1, request.batchSize ?? 1));
    const resultCardIds: string[] = [];
    const reusedCardIds: string[] = [];

    for (let index = 0; index < batchSize; index += 1) {
      const outcome = await generateOneCard({
        prisma,
        provider,
        userId,
        language,
        cardType: job.cardType,
        request,
        diversitySeed: index + 1,
      });

      if (outcome.kind === "created") {
        resultCardIds.push(outcome.cardId);
      } else {
        reusedCardIds.push(outcome.cardId);
      }
    }

    const primaryId = resultCardIds[0] ?? reusedCardIds[0] ?? null;
    if (!primaryId) {
      throw new Error("Generation produced no usable card.");
    }

    return prisma.contentGenerationJob.update({
      where: { id: jobId },
      data: {
        status: "SUCCEEDED",
        resultCardId: primaryId,
        error: null,
        request: {
          ...request,
          resultCardIds,
          reusedCardIds,
        } as Prisma.InputJsonValue,
      },
    });
  } catch (error) {
    const validationFailed =
      (error instanceof DomainError && error.code === "VALIDATION") ||
      (error instanceof Error && error.name === "ZodError");
    const message = validationFailed
      ? error instanceof DomainError
        ? error.message
        : "Generated card failed schema validation."
      : "Generation failed.";
    await failJob(prisma, jobId, message);
    if (validationFailed) {
      return prisma.contentGenerationJob.findUniqueOrThrow({ where: { id: jobId } });
    }
    throw error;
  }
}

async function generateOneCard(input: {
  prisma: PrismaClient;
  provider: LLMProvider;
  userId: string;
  language: { id: string; code: string; name: string };
  cardType: CardType;
  request: GenerationRequestInput;
  diversitySeed: number;
}): Promise<{ kind: "created" | "reused"; cardId: string }> {
  if (!isGenerateableCardType(input.cardType)) {
    throw new DomainError("VALIDATION", "That card type cannot be generated yet.");
  }

  const context = await buildCompactGenerationContext(
    input.prisma,
    input.userId,
    input.language,
    input.request,
    input.diversitySeed,
  );
  const prompt = getCardGenerationPrompt(input.cardType);
  const generated = await generateStructuredOperation({
    prisma: input.prisma,
    provider: input.provider,
    userId: input.userId,
    operation: AI_OPERATIONS.cardGeneration,
    prompt,
    userPrompt: formatGenerationUserPrompt(context),
    model: getModelForOperation(AI_OPERATIONS.cardGeneration),
    schemaName: prompt.promptId,
    parse: (value) => generatedCardEnvelopeSchema.parse(coerceGeneratedCard(input.cardType, value)),
  });
  const envelope = generated.data;

  const parsedPayload = parseGeneratedPayload(input.cardType, envelope);
  const qualityIssues = runDeterministicQualityChecks({
    cardType: input.cardType,
    difficulty: envelope.difficulty,
    instructions: envelope.instructions,
    explanation: envelope.explanation,
    content: parsedPayload.content,
    expectedAnswer: parsedPayload.expectedAnswer,
    rubric: envelope.rubric,
  });

  if (qualityIssues.length > 0) {
    throw new DomainError("VALIDATION", `Generated card failed quality checks: ${qualityIssues[0]}`);
  }

  if (input.provider.id !== "mock") {
    const quality = await generateStructuredOperation({
      prisma: input.prisma,
      provider: input.provider,
      userId: input.userId,
      operation: AI_OPERATIONS.cardQualityCheck,
      prompt: getCardQualityCheckPrompt(),
      userPrompt: [
        `Requested objective: ${context.objective?.title ?? "unspecified"}`,
        `Requested difficulty: ${context.difficulty}`,
        "----- CARD JSON -----",
        JSON.stringify(envelope),
        "----- END CARD JSON -----",
      ].join("\n"),
      model: getModelForOperation(AI_OPERATIONS.cardQualityCheck),
      schemaName: getCardQualityCheckPrompt().promptId,
      parse: (value) => cardQualityCheckSchema.parse(value),
    });

    if (!quality.data.approved) {
      throw new DomainError(
        "VALIDATION",
        `Generated card failed AI quality check: ${quality.data.issues[0] ?? "rejected"}`,
      );
    }
  }

  const hash = cardContentHash({
    languageCode: input.language.code,
    cardType: input.cardType,
    instructions: envelope.instructions,
    scenario: envelope.scenario,
    context: envelope.context,
    content: parsedPayload.content,
    expectedAnswer: parsedPayload.expectedAnswer,
  });

  const exact = await findExactDuplicate(input.prisma, {
    languageId: input.language.id,
    cardType: input.cardType,
    contentHash: hash,
  });
  if (exact) {
    if (exact.status === "APPROVED") {
      return { kind: "reused", cardId: exact.id };
    }
    throw new DomainError("CONFLICT", "An unpublished card already occupies this content hash.");
  }

  const embedding = await generateEmbeddingOperation({
    prisma: input.prisma,
    provider: input.provider,
    userId: input.userId,
    text: cardEmbeddingText({
      languageCode: input.language.code,
      cardType: input.cardType,
      scenario: envelope.scenario,
      instructions: envelope.instructions,
      content: parsedPayload.content,
      expectedAnswer: parsedPayload.expectedAnswer,
      objectiveTitles: context.objective ? [context.objective.title] : [],
    }),
    model: getModelForOperation(AI_OPERATIONS.cardEmbedding),
  });

  const semantic = await findSemanticDuplicate(input.prisma, {
    languageId: input.language.id,
    cardType: input.cardType,
    embedding: embedding.embedding,
    embeddingModel: embedding.model,
  });
  if (semantic) {
    return { kind: "reused", cardId: semantic.id };
  }

    const created = await withTransaction(async (tx) => {
    const card = await tx.card.create({
      data: {
        languageId: input.language.id,
        cardType: input.cardType,
        difficulty: envelope.difficulty,
        status: "APPROVED",
        visibility: "SHARED",
        scenario: envelope.scenario,
        context: envelope.context,
        register: envelope.register,
        instructions: envelope.instructions,
        content: parsedPayload.content as Prisma.InputJsonValue,
        expectedAnswer: parsedPayload.expectedAnswer as Prisma.InputJsonValue,
        rubric: envelope.rubric as Prisma.InputJsonValue,
        explanation: envelope.explanation,
        tags: [...new Set(["generated", ...envelope.tags])],
        contentVersion: 1,
        generationSource: "GENERATED",
        contentHash: hash,
        embeddingModel: embedding.model,
      },
    });

    if (input.request.skillId) {
      await tx.cardSkill.create({
        data: { cardId: card.id, skillId: input.request.skillId, weight: 1 },
      });
    }
    if (input.request.topicId) {
      await tx.cardTopic.create({
        data: { cardId: card.id, topicId: input.request.topicId },
      });
    }
    if (input.request.objectiveId) {
      await tx.cardObjective.create({
        data: { cardId: card.id, objectiveId: input.request.objectiveId },
      });
    }
    const goalIds = [...new Set([input.request.goalId, ...(input.request.goalIds ?? [])].filter(Boolean))] as string[];
    for (const goalId of goalIds) {
      await tx.cardGoal.create({
        data: { cardId: card.id, goalId },
      });
    }

    const vector = `[${embedding.embedding.join(",")}]`;
    await tx.$executeRaw`
      UPDATE "Card"
      SET embedding = ${vector}::vector,
          "embeddingModel" = ${embedding.model},
          "updatedAt" = NOW()
      WHERE id = ${card.id}
    `;

    return card;
  }, input.prisma);

  return { kind: "created", cardId: created.id };
}

function parseGeneratedPayload(cardType: CardType, envelope: GeneratedCardEnvelope) {
  try {
    return parseCardPayload(cardType, envelope.content, envelope.expectedAnswer);
  } catch {
    throw new DomainError("VALIDATION", "Generated card payload is invalid.");
  }
}

async function failJob(prisma: PrismaClient, jobId: string, error: string) {
  await prisma.contentGenerationJob.update({
    where: { id: jobId },
    data: { status: "FAILED", error },
  });
}
