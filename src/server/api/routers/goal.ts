import {
  createCustomGoalSchema,
  goalDashboardSchema,
  listUserGoalsSchema,
  saveCustomRubricSchema,
  saveUserGoalsSchema,
  updateUserGoalSchema,
} from "@/server/modules/goals/schemas";
import { getGoalsDashboard } from "@/server/modules/goals/dashboard";
import {
  createCustomGoal,
  listGoalCatalog,
  listUserGoals,
  saveCustomRubric,
  saveUserGoals,
  updateUserGoal,
} from "@/server/modules/goals/service";
import { withDomainErrors } from "../map-error";
import { createTRPCRouter, protectedProcedure } from "../trpc";

export const goalRouter = createTRPCRouter({
  catalog: protectedProcedure.query(async ({ ctx }) => listGoalCatalog(ctx.userId)),
  mine: protectedProcedure.input(listUserGoalsSchema).query(async ({ ctx, input }) =>
    listUserGoals(ctx.userId, input ?? {}),
  ),
  save: protectedProcedure.input(saveUserGoalsSchema).mutation(async ({ ctx, input }) =>
    withDomainErrors(() => saveUserGoals(ctx.userId, input)),
  ),
  createCustom: protectedProcedure.input(createCustomGoalSchema).mutation(async ({ ctx, input }) =>
    withDomainErrors(() => createCustomGoal(ctx.userId, input)),
  ),
  dashboard: protectedProcedure.input(goalDashboardSchema).query(async ({ ctx, input }) =>
    withDomainErrors(() => getGoalsDashboard(ctx.userId, input ?? {})),
  ),
  saveCustomRubric: protectedProcedure.input(saveCustomRubricSchema).mutation(async ({ ctx, input }) =>
    withDomainErrors(() => saveCustomRubric(ctx.userId, input)),
  ),
  update: protectedProcedure.input(updateUserGoalSchema).mutation(async ({ ctx, input }) =>
    withDomainErrors(() => updateUserGoal(ctx.userId, input)),
  ),
});
