import { SkillProfile } from "@/components/skills/skill-profile";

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
        <SkillProfile />
      </section>
    </div>
  );
}
