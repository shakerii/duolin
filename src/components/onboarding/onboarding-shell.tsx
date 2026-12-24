"use client";

import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { DiagnosticStep } from "@/components/onboarding/diagnostic-step";
import { GoalStep } from "@/components/onboarding/goal-step";
import { LanguageStep } from "@/components/onboarding/language-step";
import { TopicStep } from "@/components/onboarding/topic-step";
import { Button } from "@/components/ui/button";
import { ONBOARDING_STEP_LABELS } from "@/server/modules/users/onboarding";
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
  const welcomeMutation = useMutation(
    trpc.user.advanceWelcome.mutationOptions({
      onSuccess: () => router.refresh(),
      onError: (mutationError) => setError(mutationError.message),
    }),
  );

  return (
    <section className="mx-auto w-full max-w-2xl space-y-6 rounded-xl border border-border bg-card p-6 shadow-sm">
      <div className="space-y-2">
        <p className="text-sm font-medium text-accent">
          Step {Math.min(step + 1, stepCount)} of {stepCount}
        </p>
        <h1 className="text-2xl font-semibold tracking-tight">
          {step === 0 ? `Welcome, ${name}` : ONBOARDING_STEP_LABELS[step] ?? "Onboarding"}
        </h1>
        <p className="text-muted-foreground">{stepCopy(step)}</p>
      </div>
      <ol className="grid gap-2 text-sm text-muted-foreground sm:grid-cols-5">
        {ONBOARDING_STEP_LABELS.map((label, index) => (
          <li
            key={label}
            className={`rounded-md border px-3 py-2 ${
              index === step ? "border-border bg-muted text-foreground" : "border-border"
            }`}
          >
            {index + 1}. {label}
          </li>
        ))}
      </ol>
      {step === 0 ? (
        <Button
          type="button"
          onClick={() => {
            setError(null);
            welcomeMutation.mutate();
          }}
          disabled={welcomeMutation.isPending}
        >
          {welcomeMutation.isPending ? "Saving…" : "Continue"}
        </Button>
      ) : null}
      {step === 1 ? <LanguageStep onSaved={() => router.refresh()} /> : null}
      {step === 2 ? <GoalStep onSaved={() => router.refresh()} /> : null}
      {step === 3 ? <TopicStep onSaved={() => router.refresh()} /> : null}
      {step === 4 ? <DiagnosticStep /> : null}
      {error ? <p className="text-sm text-amber-700 dark:text-amber-300">{error}</p> : null}
    </section>
  );
}

function stepCopy(step: number): string {
  switch (step) {
    case 1:
      return "Native, explanation, interface, and target languages are stored separately.";
    case 2:
      return "Goals are data-driven. You can keep more than one active goal.";
    case 3:
      return "Topics shape later practice. You can skip this and add topics later.";
    case 4:
      return "The diagnostic builds a first skill profile from a small sample, not every skill.";
    default:
      return "This setup captures your languages, goals, topics, and a first skill estimate.";
  }
}
