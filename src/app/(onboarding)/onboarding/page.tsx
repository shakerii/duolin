import { Suspense } from "react";
import { OnboardingShell } from "@/components/onboarding/onboarding-shell";
import { requireServerSession } from "@/server/auth/session";
import { getOnboardingState } from "@/server/modules/users/service";

async function OnboardingContent() {
  const session = await requireServerSession();
  const onboarding = await getOnboardingState(session.user.id);

  return <OnboardingShell name={session.user.name} step={onboarding.step} stepCount={onboarding.stepCount} />;
}

export default function OnboardingPage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col justify-center px-6 py-16">
      <Suspense fallback={<p className="text-sm text-muted-foreground">Loading onboarding…</p>}>
        <OnboardingContent />
      </Suspense>
    </main>
  );
}
