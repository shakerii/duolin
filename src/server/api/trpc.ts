import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import { getAuthSession } from "@/server/auth/session";

export type TRPCContext = {
  headers: Headers;
  userId: string | null;
};

export async function createTRPCContext(opts: { headers: Headers }): Promise<TRPCContext> {
  const session = await getAuthSession(opts.headers);
  return {
    headers: opts.headers,
    userId: session?.user.id ?? null,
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
