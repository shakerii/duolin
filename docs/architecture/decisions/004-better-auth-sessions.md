# ADR 004: Better Auth session authentication

- Status: Accepted
- Date: 2026-12-24

## Context

The app needs first-party accounts, protected routes, and a server-derived user identity. Client-supplied user IDs are not acceptable for authorization.

## Decision

Use Better Auth with the Prisma adapter and httpOnly session cookies.

- Email/password for the first release
- Session user id is the only identity used by protected tRPC procedures
- Auth is implemented in Phase 3; the foundation only prepares schema and env placeholders

## Consequences

- Authorization is centralized in session middleware / protected procedures.
- Additional OAuth providers can be added later without changing the identity rule.

## Alternatives considered

- Auth.js: viable, but Better Auth has a simpler Prisma + Next.js App Router path for this stack.
- Stateless JWTs in localStorage: rejected; weaker session control for a learning app with personal data.
- Clerk/hosted auth: rejected to keep identity data in our PostgreSQL and avoid an extra vendor for MVP.
