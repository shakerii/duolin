"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { useTRPC } from "@/trpc/client";

type LanguageStepProps = {
  onSaved?: () => void;
};

export function LanguageStep({ onSaved }: LanguageStepProps) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const languagesQuery = useQuery(trpc.language.list.queryOptions());
  const preferencesQuery = useQuery(trpc.language.preferences.queryOptions());
  const [error, setError] = useState<string | null>(null);
  const [nativeLanguageId, setNativeLanguageId] = useState("");
  const [explanationLanguageId, setExplanationLanguageId] = useState("");
  const [interfaceLanguageId, setInterfaceLanguageId] = useState("");
  const [targetLanguageId, setTargetLanguageId] = useState("");
  const [preferredDialect, setPreferredDialect] = useState("");

  const languages = languagesQuery.data ?? [];
  const hydrated = preferencesQuery.data;

  const values = useMemo(
    () => ({
      nativeLanguageId: nativeLanguageId || hydrated?.nativeLanguageId || "",
      explanationLanguageId: explanationLanguageId || hydrated?.explanationLanguageId || "",
      interfaceLanguageId: interfaceLanguageId || hydrated?.interfaceLanguageId || "",
      targetLanguageId: targetLanguageId || hydrated?.primaryTargetLanguageId || "",
      preferredDialect: preferredDialect || hydrated?.preferredDialect || "",
    }),
    [
      explanationLanguageId,
      hydrated,
      interfaceLanguageId,
      nativeLanguageId,
      preferredDialect,
      targetLanguageId,
    ],
  );

  const saveMutation = useMutation(
    trpc.language.savePreferences.mutationOptions({
      onSuccess: async () => {
        await queryClient.invalidateQueries();
        onSaved?.();
      },
      onError: (mutationError) => setError(mutationError.message),
    }),
  );

  if (languagesQuery.isLoading || preferencesQuery.isLoading) {
    return <p className="text-sm text-muted-foreground">Loading languages…</p>;
  }

  if (languagesQuery.error || preferencesQuery.error) {
    return <p className="text-sm text-amber-700 dark:text-amber-300">Could not load languages.</p>;
  }

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        setError(null);
        saveMutation.mutate({
          nativeLanguageId: values.nativeLanguageId,
          explanationLanguageId: values.explanationLanguageId,
          interfaceLanguageId: values.interfaceLanguageId,
          targetLanguageIds: [values.targetLanguageId],
          primaryTargetLanguageId: values.targetLanguageId,
          preferredDialect: values.preferredDialect || undefined,
        });
      }}
    >
      <LanguageSelect
        id="native-language"
        label="Native language"
        value={values.nativeLanguageId}
        languages={languages}
        onChange={setNativeLanguageId}
      />
      <LanguageSelect
        id="explanation-language"
        label="Preferred explanation language"
        hint="This can differ from your native language."
        value={values.explanationLanguageId}
        languages={languages}
        onChange={setExplanationLanguageId}
      />
      <LanguageSelect
        id="interface-language"
        label="Interface language"
        value={values.interfaceLanguageId}
        languages={languages}
        onChange={setInterfaceLanguageId}
      />
      <LanguageSelect
        id="target-language"
        label="Target language"
        value={values.targetLanguageId}
        languages={languages}
        onChange={setTargetLanguageId}
      />
      <div className="space-y-2">
        <Label htmlFor="dialect">Preferred dialect or locale (optional)</Label>
        <input
          id="dialect"
          className="flex h-10 w-full rounded-md border border-border bg-card px-3 py-2 text-sm"
          value={values.preferredDialect}
          onChange={(event) => setPreferredDialect(event.target.value)}
        />
      </div>
      {error ? <p className="text-sm text-amber-700 dark:text-amber-300">{error}</p> : null}
      <Button type="submit" disabled={saveMutation.isPending}>
        {saveMutation.isPending ? "Saving…" : "Save languages"}
      </Button>
    </form>
  );
}

function LanguageSelect({
  id,
  label,
  hint,
  value,
  languages,
  onChange,
}: {
  id: string;
  label: string;
  hint?: string;
  value: string;
  languages: { id: string; name: string; nativeName: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {hint ? <p className="text-sm text-muted-foreground">{hint}</p> : null}
      <Select id={id} value={value} onChange={(event) => onChange(event.target.value)} required>
        <option value="">Select a language</option>
        {languages.map((language) => (
          <option key={language.id} value={language.id}>
            {language.name} · {language.nativeName}
          </option>
        ))}
      </Select>
    </div>
  );
}
