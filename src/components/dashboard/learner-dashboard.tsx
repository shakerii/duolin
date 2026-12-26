"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { NotificationInbox } from "@/components/dashboard/notification-inbox";
import { Badge } from "@/components/ui/badge";
import { useTRPC } from "@/trpc/client";

function formatScore(score: number | null) {
  if (score == null) {
    return "No score";
  }
  return `Attempt score ${Math.round(score * 100)}`;
}

export function LearnerDashboard() {
  const trpc = useTRPC();
  const dashboardQuery = useQuery(trpc.recommendation.dashboard.queryOptions());

  if (dashboardQuery.isLoading) {
    return <p className="text-sm text-muted-foreground">Loading today’s learning plan…</p>;
  }

  if (dashboardQuery.error || !dashboardQuery.data) {
    return (
      <p className="text-sm text-amber-700 dark:text-amber-300">
        Could not load the dashboard. Choose a target language if you have not finished setup.
      </p>
    );
  }

  const data = dashboardQuery.data;
  const recommendation = data.recommendation;

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
        <h2 className="text-sm font-medium">Today’s recommendation</h2>
        <p className="mt-2 text-sm text-muted-foreground">{recommendation.reason}</p>
        {recommendation.card ? (
          <div className="mt-4 space-y-3">
            <div className="flex flex-wrap gap-2">
              <Badge>{recommendation.card.cardType.replaceAll("_", " ").toLowerCase()}</Badge>
              <Badge>Difficulty {recommendation.card.difficulty}</Badge>
              {recommendation.card.skills.map((skill) => (
                <Badge key={skill.id}>{skill.name}</Badge>
              ))}
              {recommendation.objective ? <Badge>{recommendation.objective.title}</Badge> : null}
            </div>
            <p className="text-sm">{recommendation.card.instructions}</p>
            <p className="text-sm text-muted-foreground">{recommendation.expectedBenefit}</p>
            <Link
              href="/learn"
              className="inline-flex h-10 items-center rounded-md bg-accent px-4 text-sm font-medium text-accent-foreground hover:bg-accent/90"
            >
              Start recommended card
            </Link>
          </div>
        ) : (
          <div className="mt-4 space-y-2">
            <p className="text-sm text-muted-foreground">
              No approved practice card is ready yet.
              {recommendation.needsGeneration
                ? " A small validated batch is being prepared for this objective."
                : ""}
            </p>
            <Link href="/explore" className="text-sm font-medium text-accent underline-offset-4 hover:underline">
              Browse Explore
            </Link>
          </div>
        )}
        {recommendation.card && recommendation.needsGeneration ? (
          <p className="mt-3 text-sm text-muted-foreground">
            A better-matching card is being generated. You can practice this library card now.
          </p>
        ) : null}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
          <h2 className="text-sm font-medium">Important weaknesses</h2>
          {data.weaknesses.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">
              No active weakness hypotheses yet. Isolated mistakes are not treated as confirmed weaknesses.
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {data.weaknesses.map((item) => (
                <li key={item.id} className="text-sm">
                  <Link href={`/skills/weaknesses/${item.id}`} className="font-medium hover:underline">
                    {item.skill.name}
                  </Link>
                  <p className="text-muted-foreground">{item.summary}</p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
          <h2 className="text-sm font-medium">Improving skills</h2>
          {data.improvingSkills.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">
              No skill is marked improving yet. Estimates update after diagnostic and practice evidence.
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {data.improvingSkills.map((item) => (
                <li key={item.skillId} className="text-sm">
                  <span className="font-medium">{item.name}</span>
                  <p className="text-muted-foreground">
                    Working estimate {item.estimatedAbility.toFixed(0)} · confidence {(item.confidence * 100).toFixed(0)}%
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
          <h2 className="text-sm font-medium">Due reviews</h2>
          {data.dueReviews.count === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">
              No reviews are due. After you practice a card, the next review is scheduled from recall quality.
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {data.dueReviews.items.map((item) => (
                <li key={item.cardId} className="text-sm">
                  <Link href={`/learn?cardId=${item.cardId}`} className="font-medium hover:underline">
                    {item.instructions}
                  </Link>
                  <p className="text-muted-foreground">
                    {item.cardType.replaceAll("_", " ").toLowerCase()} · difficulty {item.difficulty}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
          <h2 className="text-sm font-medium">Goal progress</h2>
          {data.goals.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">No learning goals are set for this language yet.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {data.goals.map((goal) => (
                <li key={goal.id} className="text-sm">
                  <span className="font-medium">{goal.name}</span>
                  <p className="text-muted-foreground">
                    {goal.unofficialEstimate
                      ? `${goal.unofficialEstimate.value} ${goal.unofficialEstimate.unitLabel}. ${goal.unofficialDisclaimer}`
                      : goal.estimatedAbility == null
                        ? "No skill estimates linked to this goal yet."
                        : `Working estimate ${goal.estimatedAbility.toFixed(0)} across ${goal.assessedSkillCount} assessed skills.`}
                    {goal.category === "EXAM" && !goal.unofficialEstimate
                      ? " Exam figures here are unofficial."
                      : ""}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
        <h2 className="text-sm font-medium">Notifications</h2>
        <div className="mt-3">
          <NotificationInbox />
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
        <h2 className="text-sm font-medium">Recent activity</h2>
        {data.recentActivity.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">No evaluated attempts yet.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {data.recentActivity.map((item) => (
              <li key={item.attemptId} className="text-sm">
                <span className="font-medium">{item.instructions}</span>
                <p className="text-muted-foreground">
                  {item.kind.toLowerCase()} · {formatScore(item.attemptScore)}
                  {item.skills.length > 0 ? ` · ${item.skills.join(", ")}` : ""}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
