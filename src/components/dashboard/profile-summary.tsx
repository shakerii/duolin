"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useTRPC } from "@/trpc/client";

export function ProfileSummary() {
  const trpc = useTRPC();
  const profileQuery = useQuery(trpc.user.profile.queryOptions());

  if (profileQuery.isLoading) {
    return <p className="text-sm text-muted-foreground">Loading learner profile…</p>;
  }

  if (profileQuery.error || !profileQuery.data) {
    return <p className="text-sm text-amber-700 dark:text-amber-300">Could not load the learner profile.</p>;
  }

  const profile = profileQuery.data;
  const primary = profile.targetLanguages.find((language) => language.isPrimary);

  return (
    <div className="space-y-3 text-sm">
      {!profile.profileComplete ? (
        <p className="rounded-md border border-border bg-muted px-3 py-2">
          Finish languages, goals, and the diagnostic to build a skill profile.{" "}
          <Link href="/settings" className="font-medium underline-offset-4 hover:underline">
            Review settings
          </Link>
        </p>
      ) : null}
      <dl className="grid gap-3 sm:grid-cols-2">
        <div>
          <dt className="text-muted-foreground">Native language</dt>
          <dd className="font-medium">{profile.nativeLanguage?.name ?? "Not set"}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Explanation language</dt>
          <dd className="font-medium">{profile.explanationLanguage?.name ?? "Not set"}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Target language</dt>
          <dd className="font-medium">{primary?.name ?? "Not set"}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Diagnostic</dt>
          <dd className="font-medium">{profile.diagnosticCompleted ? "Completed" : "Not finished"}</dd>
        </div>
      </dl>
    </div>
  );
}
