import { SkillProfile } from "@/components/skills/skill-profile";
import { WeaknessList } from "@/components/skills/weakness-list";

export default function SkillsPage() {
  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Skills</h1>
        <p className="mt-2 text-muted-foreground">
          Multidimensional estimates with confidence and evidence counts. They are not a CEFR level.
        </p>
      </div>
      <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
        <h2 className="text-sm font-medium">Skill estimates</h2>
        <div className="mt-4">
          <SkillProfile />
        </div>
      </section>
      <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
        <h2 className="text-sm font-medium">Weaknesses</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Hypotheses come from repeated evidence. Open one to see the attempts that support it.
        </p>
        <div className="mt-4">
          <WeaknessList />
        </div>
      </section>
    </div>
  );
}
