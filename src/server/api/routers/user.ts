import { TRPCError } from "@trpc/server";
import { sessionUserIdProbeSchema } from "@/server/modules/users/schemas";
import {
  advanceWelcomeStep,
  completeOnboarding,
  getCurrentUser,
  getLearnerProfileSummary,
  getOnboardingState,
} from "@/server/modules/users/service";
import { withDomainErrors } from "../map-error";
import { createTRPCRouter, protectedProcedure } from "../trpc";

export const userRouter = createTRPCRouter({
  me: protectedProcedure.input(sessionUserIdProbeSchema).query(async ({ ctx }) => {
    const user = await getCurrentUser(ctx.userId);
    if (!user) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "Authentication is required.",
      });
    }
    return user;
  }),
  profile: protectedProcedure.query(async ({ ctx }) => getLearnerProfileSummary(ctx.userId)),
  onboarding: protectedProcedure.query(async ({ ctx }) => getOnboardingState(ctx.userId)),
  advanceWelcome: protectedProcedure.mutation(async ({ ctx }) => advanceWelcomeStep(ctx.userId)),
  completeOnboarding: protectedProcedure.mutation(async ({ ctx }) =>
    withDomainErrors(() => completeOnboarding(ctx.userId)),
  ),
});
