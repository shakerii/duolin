import { Suspense } from "react";
import { AppShellFallback } from "@/components/layout/app-shell-fallback";
import { AuthenticatedAppShell } from "@/components/layout/authenticated-app-shell";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<AppShellFallback />}>
      <AuthenticatedAppShell>{children}</AuthenticatedAppShell>
    </Suspense>
  );
}
