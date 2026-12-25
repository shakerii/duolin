import { HealthStatus } from "@/components/dashboard/health-status";
import { LearnerDashboard } from "@/components/dashboard/learner-dashboard";
import { ProfileSummary } from "@/components/dashboard/profile-summary";

export default function DashboardPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          Today’s recommendation, important weaknesses, and recent practice. Skill numbers are working estimates, not a
          proficiency certificate.
        </p>
      </div>
      <LearnerDashboard />
      <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
        <h2 className="text-sm font-medium">Learner profile</h2>
        <div className="mt-4">
          <ProfileSummary />
        </div>
      </section>
      <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
        <HealthStatus />
      </section>
    </div>
  );
}
