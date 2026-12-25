"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { useTRPC } from "@/trpc/client";

function statusTone(status: string): "neutral" | "success" | "warning" {
  if (status === "RESOLVED" || status === "IMPROVING") {
    return "success";
  }
  if (status === "CONFIRMED" || status === "REASSESSMENT_REQUIRED") {
    return "warning";
  }
  return "neutral";
}

export function WeaknessList() {
  const trpc = useTRPC();
  const profileQuery = useQuery(trpc.user.profile.queryOptions());
  const languageId = profileQuery.data?.targetLanguages.find((language) => language.isPrimary)?.id;
  const weaknessesQuery = useQuery({
    ...trpc.weakness.list.queryOptions({ languageId: languageId ?? "", take: 20 }),
    enabled: Boolean(languageId),
  });

  if (profileQuery.isLoading || (languageId && weaknessesQuery.isLoading)) {
    return <p className="text-sm text-muted-foreground">Loading weaknesses…</p>;
  }

  if (profileQuery.error || weaknessesQuery.error) {
    return <p className="text-sm text-amber-700 dark:text-amber-300">Could not load weakness hypotheses.</p>;
  }

  if (!languageId) {
    return <p className="text-sm text-muted-foreground">Choose a target language to see weakness hypotheses.</p>;
  }

  const items = weaknessesQuery.data?.items ?? [];
  if (items.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No active weakness hypotheses yet. Isolated mistakes are not treated as confirmed weaknesses.
      </p>
    );
  }

  return (
    <ul className="space-y-2">
      {items.map((item) => (
        <li key={item.id} className="rounded-md border border-border px-3 py-2 text-sm">
          <div className="flex items-center justify-between gap-3">
            <Link href={`/skills/weaknesses/${item.id}`} className="font-medium hover:underline">
              {item.skill.name}
              {item.objective ? ` · ${item.objective.title}` : ""}
            </Link>
            <Badge tone={statusTone(item.status)}>{item.status.replaceAll("_", " ")}</Badge>
          </div>
          <p className="mt-1 text-muted-foreground">{item.summary}</p>
          <p className="mt-1 text-muted-foreground">
            Confidence {(item.confidence * 100).toFixed(0)}% · {item.negativeCount} unsuccessful ·{" "}
            {item.positiveCount} successful
          </p>
        </li>
      ))}
    </ul>
  );
}
