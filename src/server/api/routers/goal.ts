import {
  createCustomGoalSchema,
  listUserGoalsSchema,
  saveUserGoalsSchema,
} from "@/server/modules/goals/schemas";
import {
  createCustomGoal,
  listGoalCatalog,
  listUserGoals,
  saveUserGoals,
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
});
