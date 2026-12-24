import { assessmentRouter } from "./routers/assessment";
import { cardRouter } from "./routers/card";
import { learningRouter } from "./routers/learning";
import { goalRouter } from "./routers/goal";
import { healthRouter } from "./routers/health";
import { languageRouter } from "./routers/language";
import { skillRouter } from "./routers/skill";
import { topicRouter } from "./routers/topic";
import { userRouter } from "./routers/user";
import { createTRPCRouter } from "./trpc";

export const appRouter = createTRPCRouter({
  health: healthRouter,
  user: userRouter,
  language: languageRouter,
  goal: goalRouter,
  topic: topicRouter,
  skill: skillRouter,
  assessment: assessmentRouter,
  card: cardRouter,
  learning: learningRouter,
});

export type AppRouter = typeof appRouter;
