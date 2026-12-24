import { HealthStatus } from "@/components/dashboard/health-status";

export default function DashboardPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          Foundation shell. Learning recommendations, weaknesses, and reviews will appear here after later phases.
        </p>
      </div>
      <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
        <HealthStatus />
      </section>
    </div>
  );
}
