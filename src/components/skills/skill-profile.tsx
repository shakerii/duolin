"use client";

import { useQuery } from "@tanstack/react-query";
import { useTRPC } from "@/trpc/client";

export function SkillProfile() {
  const trpc = useTRPC();
  const profileQuery = useQuery(trpc.user.profile.queryOptions());
  const languageId = profileQuery.data?.targetLanguages.find((language) => language.isPrimary)?.id;
  const statesQuery = useQuery({
    ...trpc.skill.states.queryOptions({ languageId: languageId ?? "", take: 50 }),
    enabled: Boolean(languageId),
  });

  if (profileQuery.isLoading || (languageId && statesQuery.isLoading)) {
    return <p className="text-sm text-muted-foreground">Loading skill profile…</p>;
  }

  if (profileQuery.error || statesQuery.error) {
    return <p className="text-sm text-amber-700 dark:text-amber-300">Could not load skill estimates.</p>;
  }

  if (!languageId) {
    return <p className="text-sm text-muted-foreground">Choose a target language to see skill estimates.</p>;
  }

  const items = statesQuery.data?.items ?? [];
  if (items.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No skill estimates yet. Finish the diagnostic to create an initial profile.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        These numbers are estimates from diagnostic evidence, not proven proficiency.
      </p>
      <ul className="space-y-2">
        {items.map((item) => (
          <li key={item.id} className="rounded-md border border-border px-3 py-2 text-sm">
            <div className="flex items-center justify-between gap-3">
              <span className="font-medium">{item.skill.name}</span>
              <span className="text-muted-foreground">{item.status}</span>
            </div>
            <p className="mt-1 text-muted-foreground">
              Ability {item.estimatedAbility.toFixed(0)} · confidence {(item.confidence * 100).toFixed(0)}% · evidence{" "}
              {item.evidenceCount}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
