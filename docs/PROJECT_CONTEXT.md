# Project context

Snapshot for coding agents. Update after every significant milestone.

Last updated: 2026-12-24

## What this is

Duolin is a new adaptive language-learning platform. The repository started empty. The product core is learner intelligence: evidence, skill estimates, weaknesses, and explainable recommendations.

## What has been implemented

- Project knowledge system: `AGENTS.md`, `docs/ROADMAP.md`, `skills/*/SKILL.md`, ADRs 001–009
- Supporting docs under `docs/product`, `docs/ai`, `docs/database`, `docs/api`
- Runnable foundation:
  - Next.js App Router shell (landing, dashboard, unavailable feature pages)
  - tRPC health endpoint and protected ping that fails closed
  - Prisma 7 + PostgreSQL auth stub schema and migrations, including pgvector extension
  - Redis + BullMQ worker skeleton
  - Mock LLM provider and provider interfaces
  - Local storage helper
  - Vitest unit tests
  - Playwright specs wired to system Chrome

Not implemented yet:

- Authentication and onboarding
- Full learner-intelligence schema and seed taxonomy
- Diagnostic, cards, evaluation, teaching
- Weakness engine and recommendations
- Exams, interviews, audio, notifications
- Production deployment
- Live OpenAI adapter

Do not treat foundation scaffolding as a completed learning product.

## Current architecture

- Modular monolith (ADR 001)
- Next.js App Router + tRPC + Prisma + PostgreSQL/pgvector + Redis/BullMQ
- Better Auth planned for Phase 3 (ADR 004)
- AI behind provider interfaces; mock provider for tests and missing keys (ADR 003)
- Shared card library, private progress (ADR 007)

See `AGENTS.md` for folder and dependency rules.

## Important database models

Currently migrated:

- `User`, `Session`, `Account`, `Verification` (Better Auth-compatible stub)

Planned, not migrated yet:

- Preferences: `Language`, `UserLanguage`, `LearningGoal`, `UserLearningGoal`, `Topic`, `UserTopicPreference`
- Taxonomy: `Skill`, `LearningObjective`
- Content: `Card` and join tables
- Practice: `CardAttempt`, `Evaluation`
- Intelligence: `LearnerSkillState`, `SkillEvidence`, `WeaknessHypothesis`, `SkillStateHistory`
- Memory: `UserCardState`, `ReviewSchedule`
- Ops: notifications, generation jobs, prompt versions, AI usage
- Interview/audio: sessions, messages, evaluations, audio assets

Phase 2 adds the remaining domain models and seed data.

## Current providers and integrations

- LLM: interface + mock provider; OpenAI adapter not implemented yet
- TTS/STT: interfaces only
- Storage: local disk helper
- Notifications: not implemented
- Redis/Postgres: Docker Compose on host ports 5433 and 6380

## Completed milestones

- Repository inspected: brand-new empty project
- Architecture decisions recorded
- Roadmap and agent skills created
- Runnable local foundation boots; health checks report database, Redis, and mock AI as available

## Current blockers

- Playwright's bundled Chromium download is blocked in this environment; E2E uses system Google Chrome
- Host ports 5432/6379 are already used by other local containers, so Duolin Compose uses 5433/6380

## Next recommended tasks

1. Phase 2: full domain schema and seed taxonomy
2. Phase 3: Better Auth and onboarding
3. Phase 4: learner profile and diagnostic

Follow `docs/ROADMAP.md`. Do not skip to interview, exam, or audio features.

## Pending decisions

- Production hosting target (deferred until Phase 15)
- First live speech vendor (deferred until Phase 13)
- OAuth providers beyond email/password (deferred)

## Invariants

- No CEFR ladder as core progression
- Evidence before weakness claims
- No official exam-score claims
- No AI output directly mutating learner state
- No prompts in routers or React components
