# ADR 001: Modular monolith

- Status: Accepted
- Date: 2026-12-24

## Context

Duolin needs many domains (auth, learner intelligence, content, evaluation, teaching, interviews, audio, notifications) but is a new product. Premature microservices would add operational cost without a scaling need.

## Decision

Build a modular monolith in one Next.js repository.

- Domain modules live under `src/server/modules`.
- tRPC is the application API.
- Background workers run as a separate process from the same repo.
- PostgreSQL is the source of truth; Redis is cache and queues.

## Consequences

- Clear module boundaries are mandatory to keep the monolith maintainable.
- Workers can later be deployed separately without splitting the codebase.
- Cross-module calls go through public services, not foreign repositories.

## Alternatives considered

- Microservices: rejected as premature.
- Backend-for-frontend plus separate API service: rejected until there is a real deployment or team boundary.
