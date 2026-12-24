import { Suspense } from "react";
import { redirectAuthenticatedUser } from "@/server/auth/session";

async function RedirectIfAuthenticated({ children }: { children: React.ReactNode }) {
  await redirectAuthenticatedUser();
  return children;
}

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-6 py-16">
          <p className="text-sm text-muted-foreground">Checking your session…</p>
        </main>
      }
    >
      <RedirectIfAuthenticated>{children}</RedirectIfAuthenticated>
    </Suspense>
  );
}
