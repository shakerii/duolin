import { recommendationLanguageSchema } from "@/server/modules/recommendation/schemas";
import { getLearnerDashboard } from "@/server/modules/recommendation/dashboard";
import { getTodayRecommendation } from "@/server/modules/recommendation/service";
import { withDomainErrors } from "../map-error";
import { createTRPCRouter, protectedProcedure } from "../trpc";

export const recommendationRouter = createTRPCRouter({
  today: protectedProcedure.input(recommendationLanguageSchema.optional()).query(({ ctx, input }) =>
    withDomainErrors(() => getTodayRecommendation(ctx.userId, input ?? {})),
  ),
  dashboard: protectedProcedure.input(recommendationLanguageSchema.optional()).query(({ ctx, input }) =>
    withDomainErrors(() => getLearnerDashboard(ctx.userId, input ?? {})),
  ),
});
