import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import { getPrisma } from "@/server/db/client";

export type TransactionClient = Prisma.TransactionClient;

export async function withTransaction<T>(
  fn: (tx: TransactionClient) => Promise<T>,
  client: PrismaClient = getPrisma(),
): Promise<T> {
  return client.$transaction(fn);
}
