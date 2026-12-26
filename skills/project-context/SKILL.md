# Project context skill

How to recover, maintain, and hand off Duolin knowledge across agent sessions.

## When to use

Read this at the start of every session and after every significant milestone.

## Cross-session rule

Never assume previous conversation context exists.

Recover state from:

1. `AGENTS.md`
2. `docs/PROJECT_CONTEXT.md`
3. `docs/ROADMAP.md`
4. Relevant `skills/*/SKILL.md`
5. `docs/architecture/decisions/`
6. The actual code and Prisma schema

If those files disagree with the code, trust the code, then update the docs.

## Start-of-session procedure

1. Read `docs/PROJECT_CONTEXT.md`
2. Read `docs/ROADMAP.md` current milestone
3. Read skills for the work you are about to do
4. Inspect the repository; do not overwrite unknown existing work
5. Continue from the next unchecked roadmap item unless the user redirected the task

Do not ask the user to restate documented decisions.

## End-of-milestone procedure

Update:

- `docs/ROADMAP.md` checkboxes
- `docs/PROJECT_CONTEXT.md` snapshot
- relevant skill files if a convention changed
- a new ADR if an architectural decision changed
- README if setup steps changed

`PROJECT_CONTEXT.md` must stay a concise snapshot:

- what is implemented
- current architecture
- important database models
- providers and integrations
- completed milestones
- blockers
- next recommended tasks

## Architectural decisions

Record decisions in `docs/architecture/decisions/` as numbered files:

`001-modular-monolith.md`

Each ADR includes:

- status
- context
- decision
- consequences
- alternatives considered

Do not silently replace an existing architecture.

## Honesty rules

- Never mark unfinished work complete
- Never claim a provider integration exists if only an interface exists
- List known limitations explicitly
- If blocked, write the blocker in `PROJECT_CONTEXT.md`

## Pending decisions

If a decision is missing:

- make a reasonable engineering choice
- document it
- continue

Ask the user only when a product decision cannot be inferred.

## Local runtime notes

- Docker Compose publishes Postgres on `5433` and Redis on `6380` (ADR 009).
- If Playwright cannot download Chromium, E2E uses system Google Chrome.

## Current product invariants

These remain true unless an ADR changes them:

- modular monolith
- multidimensional skills, not CEFR progression
- evidence before weakness claims
- shared cards, private progress
- evaluation ≠ teaching ≠ recommendation
- on-demand generation after library search
- unofficial exam scores only
- provider-agnostic AI

## Schema notes

- Reference catalogs live in `src/server/modules/catalog/` and are seeded with `pnpm db:seed`.
- Domain schema details: `docs/database/schema.md`.
- Auth identity comes from the Better Auth session. Onboarding progress lives on `LearnerProfile`.
- Phase 4 diagnostic sessions store a resume plan on `DiagnosticSession`. See ADR 013.
- Phase 5 library search and generation are documented in ADR 014. Approved cards are served from `/explore`.
- Phase 6 practice execution and evaluation are documented in ADR 015. Learners practice from `/learn`.
- Phase 7 weakness detection is documented in ADR 016. Learners inspect hypotheses from `/skills`.
- Phase 8 recommendation is documented in ADR 017. Dashboard shows today’s recommended card.
- Phase 9 teaching is documented in ADR 018. Learn offers an optional explanation after evaluation.
- Phase 10 spaced repetition and notifications are documented in ADR 019. Dashboard due reviews and Settings reminder preferences are live.
- Phase 11 exam preparation and learning goals are documented in ADR 020. `/goals` shows unofficial estimates from versioned frameworks.

## Checklist

- [ ] Context files read
- [ ] Code inspected
- [ ] Docs updated after the change
- [ ] No false “implemented” claims
