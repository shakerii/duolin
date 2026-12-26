"use client";

import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useTRPC } from "@/trpc/client";

type ReviewSchedule = {
  cardId: string;
  nextReviewAt: Date | string;
  intervalDays: number;
  recallQuality: string | null;
  algorithmVersion: string;
  suspended: boolean;
};

function formatReviewTime(value: Date | string) {
  const date = value instanceof Date ? value : new Date(value);
  return date.toLocaleString();
}

export function ReviewPanel({
  cardId,
  review,
}: {
  cardId: string;
  review: ReviewSchedule | null;
}) {
  const trpc = useTRPC();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reminderMutation = useMutation(
    trpc.notification.requestReminder.mutationOptions({
      onSuccess: (result) => {
        setError(null);
        setMessage(`Reminder saved for ${formatReviewTime(result.remindAt)}.`);
      },
      onError: (mutationError) => {
        setMessage(null);
        setError(mutationError.message);
      },
    }),
  );

  const suspendMutation = useMutation(
    trpc.review.setSuspended.mutationOptions({
      onSuccess: (result) => {
        setError(null);
        setMessage(result.suspended ? "Reviews for this card are suspended." : "Reviews for this card are active again.");
      },
      onError: (mutationError) => {
        setMessage(null);
        setError(mutationError.message);
      },
    }),
  );

  if (!review) {
    return null;
  }

  return (
    <section className="space-y-3 rounded-md border border-border p-4">
      <h2 className="font-medium">Next review</h2>
      <p className="text-sm text-muted-foreground">
        This schedule is stored separately from the card. Interval {review.intervalDays.toFixed(2)} days after{" "}
        {review.recallQuality?.replaceAll("_", " ").toLowerCase() ?? "this attempt"} · {review.algorithmVersion}.
      </p>
      <p className="text-sm">Next review {formatReviewTime(review.nextReviewAt)}.</p>
      <div className="flex flex-wrap gap-3">
        <Button
          type="button"
          variant="outline"
          disabled={reminderMutation.isPending}
          onClick={() => reminderMutation.mutate({ cardId })}
        >
          {reminderMutation.isPending ? "Saving reminder…" : "Remind me"}
        </Button>
        <Button
          type="button"
          variant="ghost"
          disabled={suspendMutation.isPending}
          onClick={() => suspendMutation.mutate({ cardId, suspended: !review.suspended })}
        >
          {review.suspended ? "Resume reviews" : "Suspend reviews"}
        </Button>
      </div>
      {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}
      {error ? <p className="text-sm text-amber-700 dark:text-amber-300">{error}</p> : null}
    </section>
  );
}
