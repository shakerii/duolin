"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useTRPC } from "@/trpc/client";

type GoalStepProps = {
  onSaved?: () => void;
};

export function GoalStep({ onSaved }: GoalStepProps) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const preferencesQuery = useQuery(trpc.language.preferences.queryOptions());
  const catalogQuery = useQuery(trpc.goal.catalog.queryOptions());
  const languageId = preferencesQuery.data?.primaryTargetLanguageId ?? "";
  const mineQuery = useQuery(
    trpc.goal.mine.queryOptions({ languageId: languageId || undefined, take: 20 }),
  );
  const [selected, setSelected] = useState<string[] | null>(null);
  const [customName, setCustomName] = useState("");
  const [customDescription, setCustomDescription] = useState("");
  const [error, setError] = useState<string | null>(null);

  const selectedIds = selected ?? mineQuery.data?.items.map((item) => item.goalId) ?? [];

  const saveMutation = useMutation(
    trpc.goal.save.mutationOptions({
      onSuccess: async () => {
        await queryClient.invalidateQueries();
        onSaved?.();
      },
      onError: (mutationError) => setError(mutationError.message),
    }),
  );
  const customMutation = useMutation(
    trpc.goal.createCustom.mutationOptions({
      onSuccess: async (goal) => {
        setSelected((current) => [...(current ?? selectedIds), goal.id]);
        setCustomName("");
        setCustomDescription("");
        await queryClient.invalidateQueries();
      },
      onError: (mutationError) => setError(mutationError.message),
    }),
  );

  if (preferencesQuery.isLoading || catalogQuery.isLoading || mineQuery.isLoading) {
    return <p className="text-sm text-muted-foreground">Loading goals…</p>;
  }

  if (!languageId) {
    return <p className="text-sm text-amber-700 dark:text-amber-300">Choose a target language first.</p>;
  }

  const catalog = catalogQuery.data ?? [];

  return (
    <div className="space-y-5">
      <fieldset className="space-y-3">
        <legend className="text-sm font-medium">Select one or more goals</legend>
        {catalog.map((goal) => {
          const checked = selectedIds.includes(goal.id);
          return (
            <label key={goal.id} className="flex gap-3 rounded-md border border-border px-3 py-2 text-sm">
              <input
                type="checkbox"
                checked={checked}
                onChange={() => {
                  setSelected(
                    checked ? selectedIds.filter((id) => id !== goal.id) : [...selectedIds, goal.id],
                  );
                }}
              />
              <span>
                <span className="font-medium">{goal.name}</span>
                <span className="mt-1 block text-muted-foreground">{goal.description}</span>
              </span>
            </label>
          );
        })}
      </fieldset>
      <div className="space-y-2 rounded-md border border-border p-3">
        <Label htmlFor="custom-goal">Add a custom goal</Label>
        <Input
          id="custom-goal"
          value={customName}
          onChange={(event) => setCustomName(event.target.value)}
          placeholder="Goal name"
        />
        <Input
          id="custom-goal-description"
          value={customDescription}
          onChange={(event) => setCustomDescription(event.target.value)}
          placeholder="Short description"
        />
        <Button
          type="button"
          variant="outline"
          disabled={customMutation.isPending}
          onClick={() => {
            setError(null);
            customMutation.mutate({ name: customName, description: customDescription });
          }}
        >
          {customMutation.isPending ? "Adding…" : "Add custom goal"}
        </Button>
      </div>
      {error ? <p className="text-sm text-amber-700 dark:text-amber-300">{error}</p> : null}
      <Button
        type="button"
        disabled={saveMutation.isPending}
        onClick={() => {
          setError(null);
          saveMutation.mutate({ languageId, goalIds: selectedIds });
        }}
      >
        {saveMutation.isPending ? "Saving…" : "Save goals"}
      </Button>
    </div>
  );
}
