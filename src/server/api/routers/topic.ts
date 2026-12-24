import {
  createCustomTopicSchema,
  listUserTopicsSchema,
  saveUserTopicsSchema,
} from "@/server/modules/topics/schemas";
import {
  createCustomTopic,
  listTopicCatalog,
  listUserTopics,
  saveUserTopics,
} from "@/server/modules/topics/service";
import { withDomainErrors } from "../map-error";
import { createTRPCRouter, protectedProcedure } from "../trpc";

export const topicRouter = createTRPCRouter({
  catalog: protectedProcedure.query(async ({ ctx }) => listTopicCatalog(ctx.userId)),
  mine: protectedProcedure.input(listUserTopicsSchema).query(async ({ ctx, input }) =>
    listUserTopics(ctx.userId, input ?? {}),
  ),
  save: protectedProcedure.input(saveUserTopicsSchema).mutation(async ({ ctx, input }) =>
    withDomainErrors(() => saveUserTopics(ctx.userId, input)),
  ),
  createCustom: protectedProcedure.input(createCustomTopicSchema).mutation(async ({ ctx, input }) =>
    withDomainErrors(() => createCustomTopic(ctx.userId, input)),
  ),
});
