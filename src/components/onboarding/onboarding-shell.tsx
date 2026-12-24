"use client";

import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useTRPC } from "@/trpc/client";

type OnboardingShellProps = {
  name: string;
  step: number;
  stepCount: number;
};

export function OnboardingShell({ name, step, stepCount }: OnboardingShellProps) {
  const router = useRouter();
  const trpc = useTRPC();
  const [error, setError] = useState<string | null>(null);
  const completeMutation = useMutation(
    trpc.user.completeOnboarding.mutationOptions({
      onSuccess: () => {
        router.push("/dashboard");
        router.refresh();
      },
      onError: (mutationError) => {
        setError(mutationError.message);
      },
    }),
  );

  return (
    <section className="mx-auto w-full max-w-xl space-y-6 rounded-xl border border-border bg-card p-6 shadow-sm">
      <div className="space-y-2">
        <p className="text-sm font-medium text-accent">
          Step {Math.min(step + 1, stepCount)} of {stepCount}
        </p>
        <h1 className="text-2xl font-semibold tracking-tight">Welcome, {name}</h1>
        <p className="text-muted-foreground">
          This first-run setup creates your learner profile. Language, goal, and diagnostic steps land in the next
          phase; for now you can finish the shell and enter the app.
        </p>
      </div>
      <ol className="space-y-2 text-sm text-muted-foreground">
        <li className="rounded-md border border-border bg-muted px-3 py-2 text-foreground">1. Create your learner profile</li>
      </ol>
      {error ? <p className="text-sm text-amber-700 dark:text-amber-300">{error}</p> : null}
      <Button
        type="button"
        onClick={() => {
          setError(null);
          completeMutation.mutate();
        }}
        disabled={completeMutation.isPending}
      >
        {completeMutation.isPending ? "Saving…" : "Continue to dashboard"}
      </Button>
    </section>
  );
}
