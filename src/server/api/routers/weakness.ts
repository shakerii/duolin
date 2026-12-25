import {
  interpretWeaknessSchema,
  listWeaknessesSchema,
  weaknessIdSchema,
} from "@/server/modules/weaknesses/schemas";
import { interpretWeakness } from "@/server/modules/weaknesses/interpret";
import { getWeaknessExplanation, listWeaknesses } from "@/server/modules/weaknesses/service";
import { withDomainErrors } from "../map-error";
import { createTRPCRouter, protectedProcedure } from "../trpc";

export const weaknessRouter = createTRPCRouter({
  list: protectedProcedure.input(listWeaknessesSchema).query(({ ctx, input }) =>
    withDomainErrors(() => listWeaknesses(ctx.userId, input)),
  ),
  get: protectedProcedure.input(weaknessIdSchema).query(({ ctx, input }) =>
    withDomainErrors(() => getWeaknessExplanation(ctx.userId, input)),
  ),
  interpret: protectedProcedure.input(interpretWeaknessSchema).mutation(({ ctx, input }) =>
    withDomainErrors(() => interpretWeakness(ctx.userId, input.hypothesisId)),
  ),
});
