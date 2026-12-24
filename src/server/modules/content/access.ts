import type { PrismaClient } from "@/generated/prisma/client";
import { DomainError } from "@/server/modules/errors";

export async function requireLearnerLanguage(
  prisma: PrismaClient,
  userId: string,
  languageId: string,
) {
  const language = await prisma.userLanguage.findUnique({
    where: { userId_languageId: { userId, languageId } },
    include: { language: true },
  });

  if (!language || !language.language.isActive) {
    throw new DomainError("FORBIDDEN", "That language is not one of your target languages.");
  }

  return language.language;
}
