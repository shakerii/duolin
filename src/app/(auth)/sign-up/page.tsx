import Link from "next/link";
import { SignUpForm } from "@/components/auth/sign-up-form";

export default function SignUpPage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-6 py-16">
      <Link href="/" className="text-sm font-medium text-accent">
        Duolin
      </Link>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight">Create an account</h1>
      <p className="mt-2 text-muted-foreground">Start with email and password. Onboarding comes next.</p>
      <div className="mt-8 rounded-xl border border-border bg-card p-6 shadow-sm">
        <SignUpForm />
      </div>
    </main>
  );
}
