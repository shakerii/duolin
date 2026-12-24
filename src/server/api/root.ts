import { healthRouter } from "./routers/health";
import { userRouter } from "./routers/user";
import { createTRPCRouter } from "./trpc";

export const appRouter = createTRPCRouter({
  health: healthRouter,
  user: userRouter,
});

export type AppRouter = typeof appRouter;
