"use client";

import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useTRPC } from "@/trpc/client";

type TeachingMode =
  | "SIMPLE"
  | "DETAILED"
  | "MORE_EXAMPLES"
  | "PRACTICE"
  | "PREFERRED_LANGUAGE"
  | "ORIGINAL_LANGUAGE";

type TeachingExplanation = {
  title: string;
  simpleExplanation: string;
  detailedExplanation: string | null;
  whyProblematic: string;
  correctedVersion: string;
  comparison: string;
  examples: string[];
  commonMistakes: string[];
  whenUsed: string | null;
};

type TeachingPractice = {
  prompt: string;
  submitted: boolean;
  rawAnswer?: string | null;
  score?: number | null;
  understood?: boolean | null;
  feedback?: string | null;
};

type TeachingView = {
  mode: string;
  mistakeType: string;
  understanding: string;
  explanationLanguage: { name: string; direction: "LTR" | "RTL" };
  originalLanguage: { name: string } | null;
  preferredExplanationLanguage: { name: string };
  explanation: TeachingExplanation | null;
  practice: TeachingPractice | null;
};

export function TeachingPanel({ attemptId }: { attemptId: string }) {
  const trpc = useTRPC();
  const [teaching, setTeaching] = useState<TeachingView | null>(null);
  const [showPractice, setShowPractice] = useState(false);
  const [practiceAnswer, setPracticeAnswer] = useState("");
  const [error, setError] = useState<string | null>(null);

  const requestMutation = useMutation(
    trpc.teaching.request.mutationOptions({
      onSuccess: (result) => {
        setError(null);
        setTeaching(result);
        if (result.mode === "PRACTICE") {
          setShowPractice(true);
        }
      },
      onError: (mutationError) => setError(mutationError.message),
    }),
  );

  const practiceMutation = useMutation(
    trpc.teaching.submitPractice.mutationOptions({
      onSuccess: (result) => {
        setError(null);
        setTeaching(result);
        setShowPractice(true);
      },
      onError: (mutationError) => setError(mutationError.message),
    }),
  );

  function request(mode: TeachingMode) {
    requestMutation.mutate({ attemptId, mode });
  }

  if (!teaching) {
    return (
      <section className="space-y-3 rounded-md border border-border p-4">
        <h2 className="font-medium">Concept explanation</h2>
        <p className="text-sm text-muted-foreground">
          Evaluation is complete. You can ask for a short explanation of the underlying concept.
        </p>
        {error ? <p className="text-sm text-amber-700 dark:text-amber-300">{error}</p> : null}
        <Button type="button" variant="outline" disabled={requestMutation.isPending} onClick={() => request("SIMPLE")}>
          {requestMutation.isPending ? "Preparing explanation…" : "Explain this concept"}
        </Button>
      </section>
    );
  }

  const explanation = teaching.explanation;
  const practiceSubmitted = Boolean(teaching.practice?.submitted);

  return (
    <section
      className="space-y-3 rounded-md border border-border p-4"
      dir={teaching.explanationLanguage.direction === "RTL" ? "rtl" : "ltr"}
      aria-live="polite"
    >
      <h2 className="font-medium">Concept explanation</h2>
      <p className="text-sm text-muted-foreground">
        {`Explained in ${teaching.explanationLanguage.name}. This does not change the evaluation score.`}
      </p>
      {explanation ? (
        <div className="space-y-2 text-sm">
          <p className="font-medium">{explanation.title}</p>
          <p>{explanation.simpleExplanation}</p>
          {explanation.detailedExplanation ? <p>{explanation.detailedExplanation}</p> : null}
          <p>
            <span className="font-medium">Why this answer was a problem: </span>
            {explanation.whyProblematic}
          </p>
          <p>
            <span className="font-medium">Corrected version: </span>
            {explanation.correctedVersion}
          </p>
          <p>{explanation.comparison}</p>
          {explanation.examples.length > 0 ? (
            <ul className="list-disc space-y-1 pl-5">
              {explanation.examples.map((example) => (
                <li key={example}>{example}</li>
              ))}
            </ul>
          ) : null}
          {explanation.commonMistakes.length > 0 ? (
            <ul className="list-disc space-y-1 pl-5">
              {explanation.commonMistakes.map((mistake) => (
                <li key={mistake}>{mistake}</li>
              ))}
            </ul>
          ) : null}
          {explanation.whenUsed ? <p className="text-muted-foreground">{explanation.whenUsed}</p> : null}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">The explanation is not available yet.</p>
      )}

      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" variant="outline" disabled={requestMutation.isPending} onClick={() => request("SIMPLE")}>
          Simple explanation
        </Button>
        <Button type="button" size="sm" variant="outline" disabled={requestMutation.isPending} onClick={() => request("DETAILED")}>
          More detail
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={requestMutation.isPending}
          onClick={() => request("MORE_EXAMPLES")}
        >
          More examples
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={requestMutation.isPending}
          onClick={() => request("PREFERRED_LANGUAGE")}
        >
          {`Explain in ${teaching.preferredExplanationLanguage.name}`}
        </Button>
        {teaching.originalLanguage ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={requestMutation.isPending}
            onClick={() => request("ORIGINAL_LANGUAGE")}
          >
            {`Explain in ${teaching.originalLanguage.name}`}
          </Button>
        ) : null}
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={requestMutation.isPending || !teaching.practice}
          onClick={() => {
            setShowPractice(true);
            request("PRACTICE");
          }}
        >
          Practice this concept
        </Button>
      </div>

      {requestMutation.isPending ? <p className="text-sm text-muted-foreground">Updating explanation…</p> : null}

      {showPractice && teaching.practice ? (
        <div className="space-y-2">
          <p className="text-sm font-medium">Concept check</p>
          <p className="text-sm">{teaching.practice.prompt}</p>
          {practiceSubmitted ? (
            <div className="space-y-1 text-sm">
              <p>{teaching.practice.feedback}</p>
              <p className="text-muted-foreground">
                {teaching.understanding === "UNDERSTOOD"
                  ? "The concept check was understood."
                  : "The concept check was not yet understood."}
              </p>
            </div>
          ) : (
            <>
              <Textarea
                aria-label="Concept check answer"
                value={practiceAnswer}
                onChange={(event) => setPracticeAnswer(event.target.value)}
                disabled={practiceMutation.isPending}
              />
              <Button
                type="button"
                disabled={practiceMutation.isPending || practiceAnswer.trim().length === 0}
                onClick={() => practiceMutation.mutate({ attemptId, answer: practiceAnswer })}
              >
                {practiceMutation.isPending ? "Checking…" : "Submit concept check"}
              </Button>
            </>
          )}
        </div>
      ) : null}

      {error ? <p className="text-sm text-amber-700 dark:text-amber-300">{error}</p> : null}
    </section>
  );
}
