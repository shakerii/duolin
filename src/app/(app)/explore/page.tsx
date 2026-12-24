import { CardLibrary } from "@/components/cards/card-library";

export default function ExplorePage() {
  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Explore</h1>
        <p className="mt-2 text-muted-foreground">
          Browse the shared card library by language, type, skill, topic, and difficulty. Open a practiceable card in
          Learn when you want to answer it.
        </p>
      </div>
      <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
        <CardLibrary />
      </section>
    </div>
  );
}
