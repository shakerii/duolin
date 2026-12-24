import { getPrisma } from "@/server/db/client";
import { enqueueContentGenerationJob } from "@/server/jobs/content-generation";
import { listCardTypeDefinitions } from "./card-types";
import {
  findOrGenerateCards,
  getGenerationJob,
  processContentGenerationJob,
  requestGeneration,
} from "./generation";
import { getLibraryCard, searchLibraryCards } from "./library";
import type { FindOrGenerateInput, GenerationRequestInput, LibrarySearchInput } from "./schemas";

export function listRegisteredCardTypes() {
  return listCardTypeDefinitions().map((definition) => ({
    cardType: definition.cardType,
    generateable: definition.generateable,
    practiceable: definition.practiceable,
  }));
}

export async function searchCards(userId: string, input: LibrarySearchInput) {
  return searchLibraryCards(getPrisma(), userId, input);
}

export async function getCard(userId: string, cardId: string) {
  return getLibraryCard(getPrisma(), userId, cardId);
}

export async function requestCardGeneration(userId: string, input: GenerationRequestInput) {
  const prisma = getPrisma();
  const job = await requestGeneration(userId, input, { prisma });
  await dispatchGenerationJob(job.id, prisma);
  return getGenerationJob(userId, job.id, prisma);
}

export async function findOrGenerate(userId: string, input: FindOrGenerateInput) {
  const prisma = getPrisma();
  const result = await findOrGenerateCards(userId, input, { prisma });
  if (result.job) {
    await dispatchGenerationJob(result.job.id, prisma);
    return {
      ...result,
      job: await getGenerationJob(userId, result.job.id, prisma),
    };
  }
  return result;
}

export async function getCardGenerationJob(userId: string, jobId: string) {
  return getGenerationJob(userId, jobId, getPrisma());
}

async function dispatchGenerationJob(jobId: string, prisma: ReturnType<typeof getPrisma>) {
  try {
    await enqueueContentGenerationJob(jobId);
  } catch (error) {
    console.warn("[content] queue unavailable; processing generation inline", error);
    await processContentGenerationJob(jobId, { prisma });
  }
}
