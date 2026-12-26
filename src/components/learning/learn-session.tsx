"use client";

import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  emptyAnswerForCard,
  isAnswerReady,
  PracticeCardRenderer,
  type PracticeAnswerDraft,
} from "@/components/learning/card-renderers";
import { ReviewPanel } from "@/components/learning/review-panel";
import { TeachingPanel } from "@/components/learning/teaching-panel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useTRPC } from "@/trpc/client";

type PracticeItem = {
  attemptId: string;
  status: string;
  hintUsed: boolean;
  card: {
    id: string;
    cardType: string;
    difficulty: number;
    scenario: string | null;
    context: string | null;
    instructions: string;
    language: { id: string; code: string; name: string; direction: "LTR" | "RTL" };
    skills: { id: string; name: string }[];
    topics: { id: string; name: string }[];
    content: {
      prompt: string;
      passage?: string;
      options?: { id: string; text: string }[];
      textWithBlanks?: string;
      blanks?: { id: string }[];
      minWords?: number;
      maxWords?: number;
    };
  };
};

type PracticeEvaluation = {
  overallScore: number;
  dimensionScores: unknown;
  detectedErrors: unknown;
  suggestedCorrections: unknown;
  positiveObservations: unknown;
  learnerFeedback: string;
  unofficialExamScore: boolean;
  unofficialDisclaimer: string | null;
  rubricVersion: string;
  cardExplanation: string | null;
};

type ReviewSchedule = {
  cardId: string;
  nextReviewAt: Date | string;
  intervalDays: number;
  recallQuality: string | null;
  algorithmVersion: string;
  suspended: boolean;
};

function asStringList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function asScoreMap(value: unknown): Array<[string, number]> {
  if (!value || typeof value !== "object") {
    return [];
  }
  return Object.entries(value as Record<string, unknown>).flatMap(([key, score]) =>
    typeof score === "number" ? [[key, score]] : [],
  );
}

export function LearnSession() {
  const trpc = useTRPC();
  const searchParams = useSearchParams();
  const cardId = searchParams.get("cardId") ?? undefined;
  const [item, setItem] = useState<PracticeItem | null>(null);
  const [answer, setAnswer] = useState<PracticeAnswerDraft>({ text: "" });
  const [hint, setHint] = useState<string | null>(null);
  const [evaluation, setEvaluation] = useState<PracticeEvaluation | null>(null);
  const [review, setReview] = useState<ReviewSchedule | null>(null);
  const [emptyLanguage, setEmptyLanguage] = useState<string | null>(null);
  const [emptyReason, setEmptyReason] = useState<string | null>(null);
  const [recommendationReason, setRecommendationReason] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [started, setStarted] = useState(false);
  const startRequestedFor = useRef<string | null>(null);

  const startMutation = useMutation(
    trpc.learning.startOrResume.mutationOptions({
      onSuccess: (result) => {
        setError(null);
        setStarted(true);
        setHint(null);
        if (result.empty || !result.item) {
          setItem(null);
          setEvaluation(null);
          setReview(null);
          setRecommendationReason(result.recommendation?.reason ?? null);
          setEmptyReason(result.recommendation?.reason ?? null);
          setEmptyLanguage(result.language?.name ?? "this language");
          return;
        }
        setEmptyLanguage(null);
        setEmptyReason(null);
        setRecommendationReason(result.recommendation?.reason ?? null);
        setItem(result.item);
        setAnswer(emptyAnswerForCard(result.item.card));
        setEvaluation(result.evaluation);
        setReview(result.review ?? null);
      },
      onError: (mutationError) => {
        setStarted(true);
        setError(mutationError.message);
      },
    }),
  );

  const hintMutation = useMutation(
    trpc.learning.hint.mutationOptions({
      onSuccess: (result) => {
        setHint(result.hint);
        setError(null);
      },
      onError: (mutationError) => setError(mutationError.message),
    }),
  );

  const submitMutation = useMutation(
    trpc.learning.submit.mutationOptions({
      onSuccess: (result) => {
        setError(null);
        if (result.item) {
          setItem(result.item);
        }
        setEvaluation(result.evaluation);
        setReview(result.review ?? null);
      },
      onError: (mutationError) => setError(mutationError.message),
    }),
  );

  useEffect(() => {
    const key = cardId ?? "";
    if (startRequestedFor.current === key) {
      return;
    }
    startRequestedFor.current = key;
    startMutation.mutate(cardId ? { cardId } : {});
    // Start once on mount for this card selection.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cardId]);

  if (!started || startMutation.isPending) {
    return <p className="text-sm text-muted-foreground">Loading practice…</p>;
  }

  if (error && !item) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-amber-700 dark:text-amber-300">{error}</p>
        <Button type="button" onClick={() => startMutation.mutate(cardId ? { cardId } : {})}>
          Try again
        </Button>
      </div>
    );
  }

  if (emptyLanguage) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-muted-foreground">
          {emptyReason ??
            `No practice cards are available for ${emptyLanguage} yet. Browse Explore to generate a small validated batch, then return here.`}
        </p>
        <Link href="/explore" className="text-sm font-medium text-accent underline-offset-4 hover:underline">
          Open Explore
        </Link>
      </div>
    );
  }

  if (!item) {
    return <p className="text-sm text-muted-foreground">No practice card is loaded.</p>;
  }

  const submitted = Boolean(evaluation);

  return (
    <div className="space-y-5" dir={item.card.language.direction === "RTL" ? "rtl" : "ltr"}>
      {recommendationReason ? (
        <p className="rounded-md border border-border bg-muted px-3 py-2 text-sm">{recommendationReason}</p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <Badge>{item.card.cardType.replaceAll("_", " ").toLowerCase()}</Badge>
        <Badge>Difficulty {item.card.difficulty}</Badge>
        <Badge>{item.card.language.name}</Badge>
        {item.card.skills.map((skill) => (
          <Badge key={skill.id}>{skill.name}</Badge>
        ))}
        {item.card.topics.map((topic) => (
          <Badge key={topic.id}>{topic.name}</Badge>
        ))}
      </div>

      {item.card.scenario &&
      item.card.scenario !== item.card.content.passage &&
      item.card.scenario !== item.card.content.prompt ? (
        <p className="text-sm text-muted-foreground">{item.card.scenario}</p>
      ) : null}
      {item.card.context ? <p className="text-sm text-muted-foreground">{item.card.context}</p> : null}
      {item.card.instructions !== item.card.content.prompt ? (
        <p className="text-sm text-muted-foreground">{item.card.instructions}</p>
      ) : null}

      <PracticeCardRenderer
        card={item.card}
        answer={answer}
        disabled={submitted || submitMutation.isPending}
        onChange={setAnswer}
      />

      {hint ? (
        <p className="rounded-md border border-border bg-muted px-3 py-2 text-sm" role="status">
          Hint: {hint}
        </p>
      ) : null}

      {evaluation ? (
        <section className="space-y-3 rounded-md border border-border bg-muted/40 p-4" aria-live="polite">
          <h2 className="font-medium">Evaluation</h2>
          <p className="text-sm">{evaluation.learnerFeedback}</p>
          <p className="text-sm text-muted-foreground">
            {`Attempt score ${Math.round(evaluation.overallScore * 100)}. This is performance on this activity, not a skill estimate.`}
          </p>
          {evaluation.unofficialExamScore ? (
            <p className="text-sm text-muted-foreground">
              {evaluation.unofficialDisclaimer ??
                "Any exam-related score here is unofficial practice feedback, not an official exam result."}
            </p>
          ) : null}
          <p className="text-sm text-muted-foreground">Rubric {evaluation.rubricVersion}</p>
          <ul className="space-y-1 text-sm">
            {asScoreMap(evaluation.dimensionScores).map(([dimension, score]) => (
              <li key={dimension}>
                {dimension.replaceAll("-", " ")}: {(score * 100).toFixed(0)}
              </li>
            ))}
          </ul>
          {asStringList(evaluation.detectedErrors).length > 0 ? (
            <div>
              <p className="text-sm font-medium">What to revise</p>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
                {asStringList(evaluation.detectedErrors).map((entry) => (
                  <li key={entry}>{entry}</li>
                ))}
              </ul>
            </div>
          ) : null}
          {asStringList(evaluation.suggestedCorrections).length > 0 ? (
            <div>
              <p className="text-sm font-medium">Suggested correction</p>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
                {asStringList(evaluation.suggestedCorrections).map((entry) => (
                  <li key={entry}>{entry}</li>
                ))}
              </ul>
            </div>
          ) : null}
          {evaluation.cardExplanation ? (
            <p className="text-sm text-muted-foreground">{evaluation.cardExplanation}</p>
          ) : null}
        </section>
      ) : null}

      {evaluation ? <TeachingPanel key={item.attemptId} attemptId={item.attemptId} /> : null}
      {evaluation ? <ReviewPanel cardId={item.card.id} review={review} /> : null}

      {error ? <p className="text-sm text-amber-700 dark:text-amber-300">{error}</p> : null}

      <div className="flex flex-wrap gap-3">
        {!submitted ? (
          <>
            <Button
              type="button"
              variant="outline"
              disabled={hintMutation.isPending || Boolean(hint)}
              onClick={() => hintMutation.mutate({ attemptId: item.attemptId })}
            >
              {hintMutation.isPending ? "Loading hint…" : "Show hint"}
            </Button>
            <Button
              type="button"
              disabled={submitMutation.isPending || !isAnswerReady(item.card, answer)}
              onClick={() => submitMutation.mutate({ attemptId: item.attemptId, answer })}
            >
              {submitMutation.isPending ? "Evaluating…" : "Submit answer"}
            </Button>
          </>
        ) : (
          <Button
            type="button"
            disabled={startMutation.isPending}
            onClick={() => {
              setEvaluation(null);
              setReview(null);
              setHint(null);
              startMutation.mutate({});
            }}
          >
            Next card
          </Button>
        )}
      </div>
    </div>
  );
}
