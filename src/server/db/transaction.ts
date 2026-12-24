import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import { getRuntimePrisma } from "@/server/db/runtime-client";

export type TransactionClient = Prisma.TransactionClient;

export async function withTransaction<T>(
  fn: (tx: TransactionClient) => Promise<T>,
  client: PrismaClient = getRuntimePrisma(),
): Promise<T> {
  return client.$transaction(fn);
}
