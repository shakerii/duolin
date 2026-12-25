"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useTRPC } from "@/trpc/client";

type WeaknessDetailProps = {
  hypothesisId: string;
};

function isInterpretation(value: unknown): value is {
  interpretation: string;
  learnerFacingReason: string;
  caution: string;
} {
  if (!value || typeof value !== "object") {
    return false;
  }
  const record = value as Record<string, unknown>;
  return (
    typeof record.interpretation === "string" &&
    typeof record.learnerFacingReason === "string" &&
    typeof record.caution === "string"
  );
}

export function WeaknessDetail({ hypothesisId }: WeaknessDetailProps) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const detailQuery = useQuery(trpc.weakness.get.queryOptions({ hypothesisId, take: 20 }));
  const interpretMutation = useMutation(
    trpc.weakness.interpret.mutationOptions({
      onSuccess: async () => {
        await queryClient.invalidateQueries(trpc.weakness.get.queryFilter({ hypothesisId }));
      },
    }),
  );

  if (detailQuery.isLoading) {
    return <p className="text-sm text-muted-foreground">Loading weakness explanation…</p>;
  }

  if (detailQuery.error || !detailQuery.data) {
    return <p className="text-sm text-amber-700 dark:text-amber-300">Could not load this weakness explanation.</p>;
  }

  const detail = detailQuery.data;
  const interpretation = isInterpretation(detail.interpretation) ? detail.interpretation : null;

  return (
    <div className="space-y-6">
      <div>
        <Link href="/skills" className="text-sm text-muted-foreground hover:underline">
          Back to skills
        </Link>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight">
          {detail.skill.name}
          {detail.objective ? ` · ${detail.objective.title}` : ""}
        </h1>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Badge>{detail.status.replaceAll("_", " ")}</Badge>
          <span className="text-sm text-muted-foreground">
            Confidence {(detail.confidence * 100).toFixed(0)}%
          </span>
        </div>
      </div>

      <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
        <h2 className="text-sm font-medium">Why this weakness exists</h2>
        <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
          {detail.why.map((reason) => (
            <li key={reason}>{reason}</li>
          ))}
        </ul>
        {detail.skillState ? (
          <p className="mt-4 text-sm text-muted-foreground">
            Current skill estimate {detail.skillState.estimatedAbility.toFixed(0)} · skill confidence{" "}
            {(detail.skillState.confidence * 100).toFixed(0)}%. This estimate is separate from the weakness claim.
          </p>
        ) : null}
      </section>

      <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
        <h2 className="text-sm font-medium">Supporting attempts</h2>
        {detail.supportingAttempts.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">No unsuccessful attempts are linked on this page.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {detail.supportingAttempts.map((attempt) => (
              <li key={attempt.evidenceId} className="rounded-md border border-border px-3 py-2 text-sm">
                <p className="font-medium">
                  {attempt.attempt?.card.cardType.replaceAll("_", " ") ?? attempt.evidenceType} · {attempt.modality}
                </p>
                <p className="mt-1 text-muted-foreground">{attempt.observedBehavior}</p>
                <p className="mt-1 text-muted-foreground">
                  Score {attempt.score.toFixed(2)} · difficulty {attempt.difficulty}
                  {attempt.hintUsed ? " · hint used" : ""}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
        <h2 className="text-sm font-medium">Conflicting or improving evidence</h2>
        {detail.conflictingAttempts.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">No successful attempts are linked on this page.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {detail.conflictingAttempts.map((attempt) => (
              <li key={attempt.evidenceId} className="rounded-md border border-border px-3 py-2 text-sm">
                <p className="font-medium">
                  {attempt.attempt?.card.cardType.replaceAll("_", " ") ?? attempt.evidenceType} · {attempt.modality}
                </p>
                <p className="mt-1 text-muted-foreground">{attempt.observedBehavior}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
        <h2 className="text-sm font-medium">Status history</h2>
        <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
          {detail.transitions.map((transition) => (
            <li key={transition.id}>
              {(transition.fromStatus ?? "NEW").replaceAll("_", " ")} → {transition.toStatus.replaceAll("_", " ")} ·{" "}
              {transition.reason}
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
        <h2 className="text-sm font-medium">Optional interpretation</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Interpretation can add wording around the detector result. It cannot change the stored status.
        </p>
        {interpretation ? (
          <div className="mt-3 space-y-2 text-sm text-muted-foreground">
            <p>{interpretation.interpretation}</p>
            <p>{interpretation.learnerFacingReason}</p>
            <p>{interpretation.caution}</p>
          </div>
        ) : (
          <div className="mt-4">
            <Button
              type="button"
              variant="outline"
              disabled={interpretMutation.isPending}
              onClick={() => interpretMutation.mutate({ hypothesisId })}
            >
              {interpretMutation.isPending ? "Interpreting…" : "Interpret this weakness"}
            </Button>
          </div>
        )}
        {interpretMutation.error ? (
          <p className="mt-3 text-sm text-amber-700 dark:text-amber-300">
            Interpretation is unavailable. The deterministic explanation above still applies.
          </p>
        ) : null}
      </section>
    </div>
  );
}
