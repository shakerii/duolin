"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useTRPC } from "@/trpc/client";

type TopicStepProps = {
  onSaved?: () => void;
};

export function TopicStep({ onSaved }: TopicStepProps) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const preferencesQuery = useQuery(trpc.language.preferences.queryOptions());
  const catalogQuery = useQuery(trpc.topic.catalog.queryOptions());
  const languageId = preferencesQuery.data?.primaryTargetLanguageId ?? "";
  const mineQuery = useQuery(
    trpc.topic.mine.queryOptions({ languageId: languageId || undefined, take: 20 }),
  );
  const [selected, setSelected] = useState<Record<string, number> | null>(null);
  const [customName, setCustomName] = useState("");
  const [customDescription, setCustomDescription] = useState("");
  const [error, setError] = useState<string | null>(null);

  const selectedMap =
    selected ??
    Object.fromEntries((mineQuery.data?.items ?? []).map((item) => [item.topicId, item.priority]));

  const saveMutation = useMutation(
    trpc.topic.save.mutationOptions({
      onSuccess: async () => {
        await queryClient.invalidateQueries();
        onSaved?.();
      },
      onError: (mutationError) => setError(mutationError.message),
    }),
  );
  const customMutation = useMutation(
    trpc.topic.createCustom.mutationOptions({
      onSuccess: async (topic) => {
        setSelected({ ...selectedMap, [topic.id]: 50 });
        setCustomName("");
        setCustomDescription("");
        await queryClient.invalidateQueries();
      },
      onError: (mutationError) => setError(mutationError.message),
    }),
  );

  if (preferencesQuery.isLoading || catalogQuery.isLoading || mineQuery.isLoading) {
    return <p className="text-sm text-muted-foreground">Loading topics…</p>;
  }

  if (!languageId) {
    return <p className="text-sm text-amber-700 dark:text-amber-300">Choose a target language first.</p>;
  }

  return (
    <div className="space-y-5">
      <fieldset className="space-y-3">
        <legend className="text-sm font-medium">Prioritize topics you care about</legend>
        {(catalogQuery.data ?? []).map((topic) => {
          const checked = topic.id in selectedMap;
          return (
            <div key={topic.id} className="rounded-md border border-border px-3 py-2 text-sm">
              <label className="flex gap-3">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => {
                    const next = { ...selectedMap };
                    if (checked) {
                      delete next[topic.id];
                    } else {
                      next[topic.id] = 50;
                    }
                    setSelected(next);
                  }}
                />
                <span>
                  <span className="font-medium">{topic.name}</span>
                  <span className="mt-1 block text-muted-foreground">{topic.description}</span>
                </span>
              </label>
              {checked ? (
                <label className="mt-2 flex items-center gap-2 text-muted-foreground">
                  Priority
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={selectedMap[topic.id] ?? 50}
                    onChange={(event) =>
                      setSelected({ ...selectedMap, [topic.id]: Number(event.target.value) })
                    }
                  />
                  <span>{selectedMap[topic.id] ?? 50}</span>
                </label>
              ) : null}
            </div>
          );
        })}
      </fieldset>
      <div className="space-y-2 rounded-md border border-border p-3">
        <Label htmlFor="custom-topic">Add a custom topic</Label>
        <Input
          id="custom-topic"
          value={customName}
          onChange={(event) => setCustomName(event.target.value)}
          placeholder="Topic name"
        />
        <Input
          id="custom-topic-description"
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
          {customMutation.isPending ? "Adding…" : "Add custom topic"}
        </Button>
      </div>
      {error ? <p className="text-sm text-amber-700 dark:text-amber-300">{error}</p> : null}
      <Button
        type="button"
        disabled={saveMutation.isPending}
        onClick={() => {
          setError(null);
          saveMutation.mutate({
            languageId,
            topics: Object.entries(selectedMap).map(([topicId, priority]) => ({ topicId, priority })),
          });
        }}
      >
        {saveMutation.isPending ? "Saving…" : "Save topics"}
      </Button>
    </div>
  );
}
