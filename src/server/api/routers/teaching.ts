import { requestTeachingSchema, submitTeachingPracticeSchema } from "@/server/modules/teaching/schemas";
import { requestTeachingExplanation, submitTeachingPractice } from "@/server/modules/teaching/service";
import { withDomainErrors } from "../map-error";
import { createTRPCRouter, protectedProcedure } from "../trpc";

export const teachingRouter = createTRPCRouter({
  request: protectedProcedure.input(requestTeachingSchema).mutation(({ ctx, input }) =>
    withDomainErrors(() => requestTeachingExplanation(ctx.userId, input)),
  ),
  submitPractice: protectedProcedure.input(submitTeachingPracticeSchema).mutation(({ ctx, input }) =>
    withDomainErrors(() => submitTeachingPractice(ctx.userId, input)),
  ),
});
