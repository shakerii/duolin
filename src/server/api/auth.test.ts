import { TRPCError } from "@trpc/server";
import { afterAll, describe, expect, it } from "vitest";
import { createPrismaClient } from "@/server/db/create-prisma-client";
import { appRouter } from "./root";
import { createCallerFactory, createTRPCContext } from "./trpc";

const databaseUrl = process.env.DATABASE_URL;
const describeIfDb = databaseUrl ? describe : describe.skip;
const createCaller = createCallerFactory(appRouter);

describe("protected tRPC procedures", () => {
  it("rejects unauthenticated callers", async () => {
    const caller = createCaller({ headers: new Headers(), userId: null });

    await expect(caller.health.protectedPing()).rejects.toMatchObject({
      code: "UNAUTHORIZED",
    } satisfies Partial<TRPCError>);
    await expect(caller.user.me()).rejects.toMatchObject({
      code: "UNAUTHORIZED",
    } satisfies Partial<TRPCError>);
  });

  it("resolves a missing session cookie to a null user id", async () => {
    const ctx = await createTRPCContext({ headers: new Headers() });
    expect(ctx.userId).toBeNull();
  });
});

describeIfDb("session-derived authorization", () => {
  const prisma = createPrismaClient(databaseUrl);
  const userId = `auth-test-${Date.now()}`;

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { id: userId } });
    await prisma.$disconnect();
  });

  it("ignores a client-provided user id and uses the session identity", async () => {
    await prisma.user.create({
      data: {
        id: userId,
        name: "Session User",
        email: `${userId}@example.com`,
        emailVerified: false,
      },
    });

    const caller = createCaller({ headers: new Headers(), userId });
    const me = await caller.user.me({ userId: "someone-else" });

    expect(me.id).toBe(userId);
    expect(me.email).toBe(`${userId}@example.com`);
  });
});
