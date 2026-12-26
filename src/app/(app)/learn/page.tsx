import { Suspense } from "react";
import { LearnSession } from "@/components/learning/learn-session";

export default function LearnPage() {
  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Learn</h1>
        <p className="mt-2 text-muted-foreground">
          Complete one card at a time. Learn uses today’s recommendation unless you open a card from Explore or a due
          review.
        </p>
      </div>
      <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
        <Suspense fallback={<p className="text-sm text-muted-foreground">Loading practice…</p>}>
          <LearnSession />
        </Suspense>
      </section>
    </div>
  );
}
