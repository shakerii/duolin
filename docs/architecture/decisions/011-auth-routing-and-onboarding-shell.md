# ADR 011: Auth routing and onboarding shell

- Status: Accepted
- Date: 2026-12-24

## Context

Phase 3 wires Better Auth into the Next.js 16 App Router app. Next.js 16 renamed middleware to `proxy`. Cache Components also require request-time session reads to sit behind Suspense. Onboarding completion must persist without adding preference columns to the Better Auth `user` table.

## Decision

- Keep Better Auth as the identity provider. Protected tRPC procedures read `userId` only from the validated session.
- Use `src/proxy.ts` for optimistic redirects based on session-cookie presence. Layouts and procedures still call `auth.api.getSession`.
- Persist onboarding progress on `LearnerProfile.onboardingStep` and `LearnerProfile.onboardingCompletedAt`.
- Create a `LearnerProfile` after user creation, and ensure one exists on first authenticated access.
- Phase 3 shipped an onboarding shell. Phase 4 extended the same `/onboarding` route with language, goal, topic, and diagnostic steps (ADR 013).

## Consequences

- Unauthenticated visitors to app routes are sent to `/sign-in`.
- Signed-in users with incomplete onboarding cannot open the dashboard.
- Later profile work extends the existing onboarding route instead of inventing a second first-run path.

## Alternatives considered

- Cookie-only authorization: rejected; proxy checks are optimistic, not a security boundary.
- Completing onboarding on the Better Auth `user` row: rejected to keep identity tables stable (ADR 010).
- Blocking dashboard access until Phase 4 profile fields exist: rejected so Phase 3 can leave the app usable.
