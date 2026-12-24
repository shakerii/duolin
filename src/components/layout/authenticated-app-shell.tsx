import { AppSidebar } from "@/components/layout/app-sidebar";
import { requireOnboardedSession } from "@/server/auth/session";
import { getCurrentUser } from "@/server/modules/users/service";

export async function AuthenticatedAppShell({ children }: { children: React.ReactNode }) {
  const session = await requireOnboardedSession();
  const user = await getCurrentUser(session.user.id);

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <AppSidebar userName={user?.name ?? session.user.name} />
      <div className="flex-1 px-6 py-8">{children}</div>
    </div>
  );
}
