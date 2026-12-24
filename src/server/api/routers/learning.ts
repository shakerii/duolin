import {
  practiceAttemptIdSchema,
  startPracticeSchema,
  submitPracticeAnswerSchema,
} from "@/server/modules/learning/schemas";
import {
  requestPracticeHint,
  startOrResumePractice,
  submitPracticeAnswer,
} from "@/server/modules/learning/service";
import { withDomainErrors } from "../map-error";
import { createTRPCRouter, protectedProcedure } from "../trpc";

export const learningRouter = createTRPCRouter({
  startOrResume: protectedProcedure.input(startPracticeSchema.optional()).mutation(({ ctx, input }) =>
    withDomainErrors(() => startOrResumePractice(ctx.userId, input ?? {})),
  ),
  hint: protectedProcedure.input(practiceAttemptIdSchema).mutation(({ ctx, input }) =>
    withDomainErrors(() => requestPracticeHint(ctx.userId, input.attemptId)),
  ),
  submit: protectedProcedure.input(submitPracticeAnswerSchema).mutation(({ ctx, input }) =>
    withDomainErrors(() => submitPracticeAnswer(ctx.userId, input)),
  ),
});
