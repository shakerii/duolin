import { afterAll, describe, expect, it } from "vitest";
import { createPrismaClient } from "@/server/db/create-prisma-client";
import { auth } from "./auth";
import { getAuthSession } from "./auth/session";

const databaseUrl = process.env.DATABASE_URL;
const describeIfDb = databaseUrl ? describe : describe.skip;

function cookieHeaderFrom(response: Response): string {
  const cookies =
    typeof response.headers.getSetCookie === "function" ? response.headers.getSetCookie() : [];
  return cookies.map((cookie) => cookie.split(";")[0]).join("; ");
}

describeIfDb("Better Auth email sessions", () => {
  const prisma = createPrismaClient(databaseUrl);
  const email = `better-auth-${Date.now()}@example.com`;
  let userId: string | undefined;

  afterAll(async () => {
    if (userId) {
      await prisma.user.deleteMany({ where: { id: userId } });
    } else {
      await prisma.user.deleteMany({ where: { email } });
    }
    await prisma.$disconnect();
  });

  it("signs up, creates a learner profile, and resolves the session from cookies", async () => {
    const response = await auth.api.signUpEmail({
      body: {
        name: "Auth Tester",
        email,
        password: "password1",
      },
      asResponse: true,
    });

    expect(response.ok).toBe(true);
    const payload = (await response.json()) as { user: { id: string; email: string } };
    userId = payload.user.id;

    const profile = await prisma.learnerProfile.findUnique({ where: { userId } });
    expect(profile).not.toBeNull();
    expect(profile?.onboardingCompletedAt).toBeNull();

    const session = await getAuthSession(new Headers({ cookie: cookieHeaderFrom(response) }));
    expect(session?.user.id).toBe(userId);
    expect(session?.user.email).toBe(email);
  });

  it("signs in with the same credentials", async () => {
    const response = await auth.api.signInEmail({
      body: {
        email,
        password: "password1",
      },
      asResponse: true,
    });

    expect(response.ok).toBe(true);
    const session = await getAuthSession(new Headers({ cookie: cookieHeaderFrom(response) }));
    expect(session?.user.email).toBe(email);
  });
});
