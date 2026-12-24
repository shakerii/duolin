import type { PrismaClient } from "@/generated/prisma/client";
import { createPrismaClient } from "@/server/db/create-prisma-client";

const globalForPrisma = globalThis as unknown as {
  runtimePrisma?: PrismaClient;
};

/** Worker-safe Prisma singleton. Next.js request code should keep using `getPrisma()`. */
export function getRuntimePrisma(): PrismaClient {
  if (!globalForPrisma.runtimePrisma) {
    globalForPrisma.runtimePrisma = createPrismaClient();
  }
  return globalForPrisma.runtimePrisma;
}
