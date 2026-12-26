"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useTRPC } from "@/trpc/client";

export function GoalsDashboard() {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const dashboardQuery = useQuery(trpc.goal.dashboard.queryOptions());
  const [error, setError] = useState<string | null>(null);
  const saveRubric = useMutation(
    trpc.goal.saveCustomRubric.mutationOptions({
      onSuccess: async () => {
        await queryClient.invalidateQueries();
      },
      onError: (mutationError) => setError(mutationError.message),
    }),
  );
  const updateGoal = useMutation(
    trpc.goal.update.mutationOptions({
      onSuccess: async () => {
        await queryClient.invalidateQueries();
      },
      onError: (mutationError) => setError(mutationError.message),
    }),
  );

  if (dashboardQuery.isLoading) {
    return <p className="text-sm text-muted-foreground">Loading goal estimates…</p>;
  }

  if (dashboardQuery.error) {
    return <p className="text-sm text-amber-700 dark:text-amber-300">{dashboardQuery.error.message}</p>;
  }

  const data = dashboardQuery.data;
  if (!data || data.goals.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Save at least one learning goal to see skill coverage and unofficial estimates.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {data.combinedGoalNote ? <p className="text-sm text-muted-foreground">{data.combinedGoalNote}</p> : null}
      {error ? <p className="text-sm text-amber-700 dark:text-amber-300">{error}</p> : null}
      {data.goals.map((goal) => (
        <article key={goal.userGoalId} className="rounded-xl border border-border bg-card p-5 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-medium">{goal.name}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{goal.description}</p>
            </div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">{goal.category.toLowerCase()}</p>
          </div>

          <p className="mt-3 text-sm">
            {goal.unofficialEstimate
              ? `${goal.unofficialEstimate.value} ${goal.unofficialEstimate.unitLabel}`
              : goal.estimatedAbility == null
                ? "No linked skill estimates yet."
                : `Working skill estimate ${goal.estimatedAbility.toFixed(0)} across ${goal.assessedSkillCount} assessed skills.`}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">{goal.unofficialDisclaimer}</p>

          {goal.framework ? (
            <div className="mt-4 space-y-2 text-sm">
              <p>
                Framework {goal.framework.title} · version {goal.framework.version}
              </p>
              <p className="text-muted-foreground">{goal.framework.sourceNotes}</p>
              <p className="text-muted-foreground">
                Suggested session {goal.framework.timeConstraints.suggestedSessionMinutes} minutes.
                {goal.framework.timeConstraints.examTimingNotes
                  ? ` ${goal.framework.timeConstraints.examTimingNotes}`
                  : ""}
              </p>
              <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
                {goal.framework.sections.map((section) => (
                  <li key={section.slug}>
                    {section.name}
                    {section.timeLimitMinutes ? ` · ${section.timeLimitMinutes} min` : ""}
                    {`: ${section.notes}`}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="mt-4">
            <h3 className="text-sm font-medium">Linked skills</h3>
            {goal.skills.length === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">No skills are linked to this goal yet.</p>
            ) : (
              <ul className="mt-2 space-y-1 text-sm">
                {goal.skills.map((skill) => (
                  <li key={skill.skillId}>
                    {skill.name}:{" "}
                    {skill.estimatedAbility == null
                      ? "unassessed"
                      : `estimate ${skill.estimatedAbility.toFixed(0)} · ${skill.status.toLowerCase()}`}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="mt-4">
            <h3 className="text-sm font-medium">Related weaknesses</h3>
            {goal.weaknesses.length === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">No active weakness hypotheses for these skills.</p>
            ) : (
              <ul className="mt-2 space-y-1 text-sm">
                {goal.weaknesses.map((weakness) => (
                  <li key={weakness.id}>
                    <Link href={`/skills/weaknesses/${weakness.id}`} className="hover:underline">
                      {weakness.skillName}
                    </Link>
                    {`: ${weakness.summary}`}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="mt-4">
            <h3 className="text-sm font-medium">Recent practice</h3>
            {goal.recentAttempts.length === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">No evaluated practice for this goal yet.</p>
            ) : (
              <ul className="mt-2 space-y-1 text-sm">
                {goal.recentAttempts.map((attempt) => (
                  <li key={attempt.attemptId}>
                    <Link href={`/learn?cardId=${attempt.cardId}`} className="hover:underline">
                      {attempt.instructions}
                    </Link>
                    {attempt.attemptScore == null
                      ? ""
                      : ` · attempt score ${Math.round(attempt.attemptScore * 100)}`}
                    {attempt.unofficialExamScore ? " · unofficial practice feedback" : ""}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <form
            className="mt-4 grid gap-2 sm:grid-cols-[1fr_auto] sm:items-end"
            onSubmit={(event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              const targetDate = String(form.get("targetDate") ?? "").trim();
              setError(null);
              updateGoal.mutate({
                userGoalId: goal.userGoalId,
                targetDate: targetDate || null,
              });
            }}
          >
            <div className="space-y-1">
              <Label htmlFor={`target-date-${goal.userGoalId}`}>Target date</Label>
              <Input
                id={`target-date-${goal.userGoalId}`}
                name="targetDate"
                type="date"
                defaultValue={toDateInputValue(goal.targetDate)}
              />
            </div>
            <Button type="submit" variant="outline" disabled={updateGoal.isPending}>
              Save date
            </Button>
          </form>

          {goal.isCustom ? (
            <form
              className="mt-4 space-y-2"
              onSubmit={(event) => {
                event.preventDefault();
                const form = new FormData(event.currentTarget);
                const dimensions = String(form.get("dimensions") ?? "")
                  .split(",")
                  .map((item) => item.trim())
                  .filter(Boolean);
                const notes = String(form.get("notes") ?? "").trim();
                setError(null);
                saveRubric.mutate({
                  goalId: goal.goalId,
                  rubric: { dimensions, notes },
                });
              }}
            >
              <Label htmlFor={`rubric-${goal.goalId}`}>Custom short-answer rubric dimensions</Label>
              <Input
                id={`rubric-${goal.goalId}`}
                name="dimensions"
                defaultValue={(goal.framework?.customDimensions ?? ["task-achievement", "clarity"]).join(", ")}
              />
              <Input
                name="notes"
                defaultValue={goal.framework?.rubricNotes ?? "Score whether the written response meets the custom goal."}
                placeholder="Rubric notes"
              />
              <Button type="submit" variant="outline" disabled={saveRubric.isPending}>
                Save custom rubric
              </Button>
            </form>
          ) : null}
        </article>
      ))}
    </div>
  );
}

function toDateInputValue(value: Date | string | null): string {
  if (!value) {
    return "";
  }
  if (typeof value === "string") {
    return /^\d{4}-\d{2}-\d{2}/.test(value) ? value.slice(0, 10) : "";
  }
  return value.toISOString().slice(0, 10);
}
