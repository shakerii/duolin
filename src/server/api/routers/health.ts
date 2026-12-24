import { createTRPCRouter, protectedProcedure, publicProcedure } from "../trpc";
import { getHealthStatus } from "@/server/modules/health/service";

export const healthRouter = createTRPCRouter({
  status: publicProcedure.query(async () => getHealthStatus()),
  protectedPing: protectedProcedure.query(({ ctx }) => ({
    ok: true,
    userId: ctx.userId,
  })),
});
