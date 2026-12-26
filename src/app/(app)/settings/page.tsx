import { Suspense } from "react";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { NotificationPreferencesForm } from "@/components/settings/notification-preferences";
import { SettingsPreferences } from "@/components/settings/settings-preferences";
import { requireOnboardedSession } from "@/server/auth/session";
import { getCurrentUser } from "@/server/modules/users/service";

async function SettingsContent() {
  const session = await requireOnboardedSession();
  const user = await getCurrentUser(session.user.id);

  return (
    <div className="max-w-2xl space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="mt-2 text-muted-foreground">
          Account access and language preferences. Explanation language stays independent of native language.
        </p>
      </div>
      <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
        <h2 className="text-sm font-medium">Account</h2>
        <dl className="mt-4 space-y-3 text-sm">
          <div>
            <dt className="text-muted-foreground">Name</dt>
            <dd className="font-medium">{user?.name ?? session.user.name}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Email</dt>
            <dd className="font-medium">{user?.email ?? session.user.email}</dd>
          </div>
        </dl>
        <div className="mt-5">
          <SignOutButton />
        </div>
      </section>
      <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
        <h2 className="text-sm font-medium">Languages</h2>
        <div className="mt-4">
          <SettingsPreferences />
        </div>
      </section>
      <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
        <h2 className="text-sm font-medium">Reminders</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Timezone, quiet hours, and channel choices apply to review reminders. Delivery can wait until quiet hours end.
        </p>
        <div className="mt-4">
          <NotificationPreferencesForm />
        </div>
      </section>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Loading account settings…</p>}>
      <SettingsContent />
    </Suspense>
  );
}
