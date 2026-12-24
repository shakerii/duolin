import "server-only";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth, type AuthSession } from "@/server/auth";
import { getOnboardingState } from "@/server/modules/users/service";

export async function getAuthSession(requestHeaders: Headers): Promise<AuthSession | null> {
  return auth.api.getSession({ headers: requestHeaders });
}

export async function getServerSession(): Promise<AuthSession | null> {
  return getAuthSession(await headers());
}

export async function requireServerSession(): Promise<AuthSession> {
  const session = await getServerSession();
  if (!session) {
    redirect("/sign-in");
  }
  return session;
}

export async function requireOnboardedSession(): Promise<AuthSession> {
  const session = await requireServerSession();
  const onboarding = await getOnboardingState(session.user.id);
  if (!onboarding.completed) {
    redirect("/onboarding");
  }
  return session;
}

export async function redirectAuthenticatedUser(): Promise<void> {
  const session = await getServerSession();
  if (!session) {
    return;
  }

  const onboarding = await getOnboardingState(session.user.id);
  redirect(onboarding.completed ? "/dashboard" : "/onboarding");
}
