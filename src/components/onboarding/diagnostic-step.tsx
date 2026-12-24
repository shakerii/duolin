"use client";

import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useTRPC } from "@/trpc/client";

type DiagnosticItem = {
  sessionId: string;
  attemptId: string;
  index: number;
  total: number;
  cardType: string;
  difficulty: number;
  scenario: string | null;
  context: string | null;
  instructions: string;
  topLevelSkill: string;
  content: {
    prompt: string;
    passage?: string;
    transcript?: string;
    options?: { id: string; text: string }[];
    minWords?: number;
  };
};

export function DiagnosticStep() {
  const router = useRouter();
  const trpc = useTRPC();
  const [item, setItem] = useState<DiagnosticItem | null>(null);
  const [optionId, setOptionId] = useState("");
  const [text, setText] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [started, setStarted] = useState(false);

  const startMutation = useMutation(
    trpc.assessment.startOrResume.mutationOptions({
      onSuccess: (result) => {
        setStarted(true);
        setError(null);
        if (result.completed || !result.item) {
          router.push("/dashboard");
          router.refresh();
          return;
        }
        setItem(result.item);
        setOptionId("");
        setText("");
      },
      onError: (mutationError) => setError(mutationError.message),
    }),
  );

  const submitMutation = useMutation(
    trpc.assessment.submit.mutationOptions({
      onSuccess: (result) => {
        setFeedback(result.feedback);
        setError(null);
        if (result.completed || !result.item) {
          router.push("/skills");
          router.refresh();
          return;
        }
        setItem(result.item);
        setOptionId("");
        setText("");
      },
      onError: (mutationError) => setError(mutationError.message),
    }),
  );

  if (!started) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">
          This short diagnostic samples speaking, writing, reading, and listening. It can be resumed if you leave
          before finishing. Estimates stay labeled as estimates.
        </p>
        {error ? <p className="text-sm text-amber-700 dark:text-amber-300">{error}</p> : null}
        <Button type="button" onClick={() => startMutation.mutate({})} disabled={startMutation.isPending}>
          {startMutation.isPending ? "Starting…" : "Start or resume diagnostic"}
        </Button>
      </div>
    );
  }

  if (!item) {
    return <p className="text-sm text-muted-foreground">Loading diagnostic…</p>;
  }

  const closed = Boolean(item.content.options?.length);

  return (
    <div className="space-y-4">
      <p className="text-sm font-medium text-accent">
        Item {item.index + 1} of {item.total} · {item.topLevelSkill}
      </p>
      {item.scenario ? <p className="text-sm text-muted-foreground">{item.scenario}</p> : null}
      {item.context ? <p className="text-sm text-muted-foreground">{item.context}</p> : null}
      {item.content.passage ? (
        <blockquote className="rounded-md border border-border bg-muted px-3 py-2 text-sm">{item.content.passage}</blockquote>
      ) : null}
      {item.content.transcript ? (
        <blockquote className="rounded-md border border-border bg-muted px-3 py-2 text-sm">
          {item.content.transcript}
        </blockquote>
      ) : null}
      <p className="font-medium">{item.content.prompt}</p>
      <p className="text-sm text-muted-foreground">{item.instructions}</p>
      {closed ? (
        <fieldset className="space-y-2">
          <legend className="sr-only">Answer choices</legend>
          {item.content.options?.map((option) => (
            <label key={option.id} className="flex gap-3 rounded-md border border-border px-3 py-2 text-sm">
              <input
                type="radio"
                name="diagnostic-option"
                checked={optionId === option.id}
                onChange={() => setOptionId(option.id)}
              />
              {option.text}
            </label>
          ))}
        </fieldset>
      ) : (
        <Textarea
          value={text}
          onChange={(event) => setText(event.target.value)}
          aria-label="Diagnostic response"
        />
      )}
      {feedback ? <p className="text-sm text-muted-foreground">{feedback}</p> : null}
      {error ? <p className="text-sm text-amber-700 dark:text-amber-300">{error}</p> : null}
      <Button
        type="button"
        disabled={submitMutation.isPending || (closed ? !optionId : text.trim().length === 0)}
        onClick={() => {
          setError(null);
          submitMutation.mutate({
            sessionId: item.sessionId,
            attemptId: item.attemptId,
            answer: closed ? { optionId } : { text },
          });
        }}
      >
        {submitMutation.isPending ? "Saving…" : "Submit answer"}
      </Button>
    </div>
  );
}
