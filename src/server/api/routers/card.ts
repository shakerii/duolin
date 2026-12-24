import {
  cardIdSchema,
  findOrGenerateSchema,
  generationJobIdSchema,
  generationRequestSchema,
  librarySearchSchema,
} from "@/server/modules/content/schemas";
import {
  findOrGenerate,
  getCard,
  getCardGenerationJob,
  listRegisteredCardTypes,
  requestCardGeneration,
  searchCards,
} from "@/server/modules/content/service";
import { withDomainErrors } from "../map-error";
import { createTRPCRouter, protectedProcedure } from "../trpc";

export const cardRouter = createTRPCRouter({
  types: protectedProcedure.query(() => listRegisteredCardTypes()),
  search: protectedProcedure.input(librarySearchSchema).query(({ ctx, input }) =>
    withDomainErrors(() => searchCards(ctx.userId, input)),
  ),
  get: protectedProcedure.input(cardIdSchema).query(({ ctx, input }) =>
    withDomainErrors(() => getCard(ctx.userId, input.cardId)),
  ),
  requestGeneration: protectedProcedure.input(generationRequestSchema).mutation(({ ctx, input }) =>
    withDomainErrors(() => requestCardGeneration(ctx.userId, input)),
  ),
  findOrGenerate: protectedProcedure.input(findOrGenerateSchema).mutation(({ ctx, input }) =>
    withDomainErrors(() => findOrGenerate(ctx.userId, input)),
  ),
  generationJob: protectedProcedure.input(generationJobIdSchema).query(({ ctx, input }) =>
    withDomainErrors(() => getCardGenerationJob(ctx.userId, input.jobId)),
  ),
});
