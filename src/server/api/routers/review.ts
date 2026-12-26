import { reviewCardIdSchema, reviewLanguageSchema, setReviewSuspendedSchema } from "@/server/modules/reviews/schemas";
import { getReviewSchedule, listDueReviews, setReviewSuspended } from "@/server/modules/reviews/service";
import { withDomainErrors } from "../map-error";
import { createTRPCRouter, protectedProcedure } from "../trpc";

export const reviewRouter = createTRPCRouter({
  due: protectedProcedure.input(reviewLanguageSchema.optional()).query(({ ctx, input }) =>
    withDomainErrors(() => listDueReviews(ctx.userId, input ?? {})),
  ),
  get: protectedProcedure.input(reviewCardIdSchema).query(({ ctx, input }) =>
    withDomainErrors(() => getReviewSchedule(ctx.userId, input.cardId)),
  ),
  setSuspended: protectedProcedure.input(setReviewSuspendedSchema).mutation(({ ctx, input }) =>
    withDomainErrors(() => setReviewSuspended(ctx.userId, input.cardId, input.suspended)),
  ),
});
