import type { CardType, PrismaClient } from "@/generated/prisma/client";

export const SEMANTIC_DUPLICATE_MAX_DISTANCE = 0.08;

function toVectorLiteral(embedding: number[]): string {
  if (embedding.length === 0 || embedding.some((value) => !Number.isFinite(value))) {
    throw new Error("Embedding vector is invalid.");
  }
  return `[${embedding.join(",")}]`;
}

export async function storeCardEmbedding(
  prisma: PrismaClient,
  input: { cardId: string; embedding: number[]; embeddingModel: string },
): Promise<void> {
  const vector = toVectorLiteral(input.embedding);
  await prisma.$executeRaw`
    UPDATE "Card"
    SET embedding = ${vector}::vector,
        "embeddingModel" = ${input.embeddingModel},
        "updatedAt" = NOW()
    WHERE id = ${input.cardId}
  `;
}

export async function findSemanticDuplicate(
  prisma: PrismaClient,
  input: {
    languageId: string;
    cardType: CardType;
    embedding: number[];
    embeddingModel: string;
    excludeCardId?: string;
  },
): Promise<{ id: string; distance: number } | null> {
  const vector = toVectorLiteral(input.embedding);
  const rows = await prisma.$queryRaw<Array<{ id: string; distance: number }>>`
    SELECT id, (embedding <=> ${vector}::vector) AS distance
    FROM "Card"
    WHERE "languageId" = ${input.languageId}
      AND "cardType"::text = ${input.cardType}
      AND status = 'APPROVED'
      AND embedding IS NOT NULL
      AND "embeddingModel" = ${input.embeddingModel}
      AND (${input.excludeCardId ?? null}::text IS NULL OR id <> ${input.excludeCardId ?? null})
    ORDER BY embedding <=> ${vector}::vector
    LIMIT 1
  `;

  const match = rows[0];
  if (!match || match.distance > SEMANTIC_DUPLICATE_MAX_DISTANCE) {
    return null;
  }

  return match;
}
