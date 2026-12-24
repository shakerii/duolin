import Link from "next/link";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col justify-center px-6 py-16">
      <p className="text-sm font-medium text-accent">Duolin</p>
      <h1 className="mt-3 text-4xl font-semibold tracking-tight">Practice the skills that actually need work.</h1>
      <p className="mt-4 max-w-2xl text-lg leading-8 text-muted-foreground">
        Duolin builds a multidimensional picture of your language ability, then selects or generates practice from
        evidence, goals, and review timing.
      </p>
      <div className="mt-8">
        <Link
          href="/dashboard"
          className="inline-flex h-11 items-center rounded-md bg-accent px-5 text-sm font-medium text-accent-foreground"
        >
          Open dashboard
        </Link>
      </div>
    </main>
  );
}
