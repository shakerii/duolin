import { Suspense } from "react";
import { requireServerSession } from "@/server/auth/session";
import { getOnboardingState } from "@/server/modules/users/service";
import { redirect } from "next/navigation";

async function OnboardingGate({ children }: { children: React.ReactNode }) {
  const session = await requireServerSession();
  const onboarding = await getOnboardingState(session.user.id);
  if (onboarding.completed) {
    redirect("/dashboard");
  }
  return children;
}

export default function OnboardingLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto flex min-h-screen w-full max-w-3xl items-center px-6">
          <p className="text-sm text-muted-foreground">Loading onboarding…</p>
        </main>
      }
    >
      <OnboardingGate>{children}</OnboardingGate>
    </Suspense>
  );
}
