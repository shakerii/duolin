import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";

export type TRPCContext = {
  headers: Headers;
  userId: string | null;
};

export async function createTRPCContext(opts: { headers: Headers }): Promise<TRPCContext> {
  // Phase 3 will resolve the Better Auth session here.
  return {
    headers: opts.headers,
    userId: null,
  };
}

const t = initTRPC.context<TRPCContext>().create({
  transformer: superjson,
});

export const createTRPCRouter = t.router;
export const createCallerFactory = t.createCallerFactory;
export const publicProcedure = t.procedure;

export const protectedProcedure = t.procedure.use(({ ctx, next }) => {
  if (!ctx.userId) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Authentication is required.",
    });
  }

  return next({
    ctx: {
      ...ctx,
      userId: ctx.userId,
    },
  });
});
