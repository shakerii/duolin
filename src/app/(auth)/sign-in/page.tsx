import { Suspense } from "react";
import Link from "next/link";
import { SignInForm } from "@/components/auth/sign-in-form";

export default function SignInPage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-6 py-16">
      <Link href="/" className="text-sm font-medium text-accent">
        Duolin
      </Link>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight">Sign in</h1>
      <p className="mt-2 text-muted-foreground">Continue with the account that holds your learner profile.</p>
      <div className="mt-8 rounded-xl border border-border bg-card p-6 shadow-sm">
        <Suspense fallback={<p className="text-sm text-muted-foreground">Loading sign-in form…</p>}>
          <SignInForm />
        </Suspense>
      </div>
    </main>
  );
}
