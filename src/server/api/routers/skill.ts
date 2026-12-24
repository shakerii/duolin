import { listLearnerSkillStatesSchema, listObjectivesSchema } from "@/server/modules/skills/schemas";
import {
  listLearnerSkillStates,
  listLearningObjectives,
  listSkillTaxonomy,
} from "@/server/modules/skills/service";
import { createTRPCRouter, protectedProcedure } from "../trpc";

export const skillRouter = createTRPCRouter({
  taxonomy: protectedProcedure.query(async () => listSkillTaxonomy()),
  objectives: protectedProcedure.input(listObjectivesSchema).query(async ({ input }) =>
    listLearningObjectives(input),
  ),
  states: protectedProcedure.input(listLearnerSkillStatesSchema).query(async ({ ctx, input }) =>
    listLearnerSkillStates(ctx.userId, input),
  ),
});
