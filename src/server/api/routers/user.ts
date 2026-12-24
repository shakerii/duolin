import { TRPCError } from "@trpc/server";
import { sessionUserIdProbeSchema } from "@/server/modules/users/schemas";
import {
  completeOnboarding,
  getCurrentUser,
  getOnboardingState,
} from "@/server/modules/users/service";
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
  onboarding: protectedProcedure.query(async ({ ctx }) => getOnboardingState(ctx.userId)),
  completeOnboarding: protectedProcedure.mutation(async ({ ctx }) => completeOnboarding(ctx.userId)),
});
