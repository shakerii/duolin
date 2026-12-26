import { GoalsDashboard } from "@/components/goals/goals-dashboard";
import { GoalStep } from "@/components/onboarding/goal-step";
import { TopicStep } from "@/components/onboarding/topic-step";

export default function GoalsPage() {
  return (
    <div className="max-w-3xl space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Goals</h1>
        <p className="mt-2 text-muted-foreground">
          Keep more than one goal active. Exam goals show unofficial practice estimates only.
        </p>
      </div>
      <GoalsDashboard />
      <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
        <h2 className="text-sm font-medium">Learning goals</h2>
        <div className="mt-4">
          <GoalStep />
        </div>
      </section>
      <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
        <h2 className="text-sm font-medium">Topics</h2>
        <div className="mt-4">
          <TopicStep />
        </div>
      </section>
    </div>
  );
}
