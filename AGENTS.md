# AGENTS.md — Duolin

Persistent instructions for coding agents working on this repository.

**Never assume previous chat context is available.** Recover project knowledge from:

1. This file
2. `docs/PROJECT_CONTEXT.md`
3. `docs/ROADMAP.md`
4. Relevant `skills/*/SKILL.md`
5. `docs/architecture/decisions/`

If a decision is already documented, follow it. Do not ask the user to restate it. If a decision is missing, make a reasonable engineering choice, document it, and continue. Ask only when an important product decision cannot be inferred.

## Product

Duolin is an adaptive language-learning platform. It continuously identifies weaknesses, understands goals, and selects or generates personalized practice.

It is a combination of:

- Personal language tutor
- Adaptive assessment engine
- AI content generation platform
- Spaced-repetition system
- Exam preparation platform
- AI interview simulator

It is **not** a quiz app with an AI integration and **not** a Duolingo clone.

Core learning loop:

1. Assess the learner
2. Build an initial skill profile
3. Identify potential weaknesses
4. Select a learning objective
5. Find suitable existing content
6. Generate new content only if necessary
7. Present a learning card
8. Evaluate the response
9. Record evidence
10. Update skill estimates
11. Schedule future reviews
12. Repeat

Every important decision must be explainable.

CEFR and exam bands may be used for optional external reporting. They must **not** control core learning progression.

## Architecture

Modular monolith. No microservices.

```text
HTTP / UI  →  tRPC routers  →  domain modules  →  repositories / Prisma
                              ↘ AI orchestration → providers
                              ↘ jobs (BullMQ)    → workers
```

Rules:

- Domain logic lives in `src/server/modules/*`.
- tRPC routers validate input, authorize, and call modules. They do not contain business rules or prompts.
- React components render; they do not own domain logic.
- Background workers are a separate process from Next.js, even in the same repo.
- PostgreSQL is the source of truth. Redis is cache and queue infrastructure.
- Cards are shared library content. Progress, attempts, and schedules are per user.

See `skills/architecture/SKILL.md`.

## Technology stack

| Area | Choice |
| --- | --- |
| App | Next.js App Router, React, TypeScript strict |
| UI | Tailwind CSS, shadcn/ui, Lucide |
| Forms / validation | React Hook Form, Zod |
| Client data | TanStack Query where appropriate, tRPC React |
| API | tRPC |
| ORM / DB | Prisma, PostgreSQL, pgvector |
| Cache / jobs | Redis, BullMQ |
| Auth | Better Auth, Prisma adapter, session cookies |
| Tests | Vitest, Playwright |
| Package manager | pnpm |

Default to Server Components. Use Client Components only for interactivity.

## Folder structure

```text
src/
  app/                 # routes, layouts, route handlers
  components/          # UI, layout, feature components
  server/
    api/               # tRPC routers
    modules/           # domain modules
    ai/                # providers, prompts, schemas, orchestration
    jobs/              # queues, workers, schedulers
    cache/
    db/
    storage/
  lib/
  hooks/
  types/
prisma/
skills/                # agent skill files (this knowledge system)
docs/
```

Adjust structure only when a boundary is unclear, and record the change in an ADR.

## Coding conventions

- Strict TypeScript. Avoid `any`. If unavoidable, document why.
- Prefer explicit domain types over loosely typed JSON.
- Validate all external input with Zod.
- Validate all AI structured outputs with Zod before use.
- Keep functions small and modules cohesive.
- Do not introduce abstraction layers without a second real implementation or a clear boundary.
- Handle errors at module boundaries with typed, consistent errors.
- Never trust client-provided user IDs. Use the authenticated session.
- Treat user text, transcripts, and generated content as untrusted.

## Naming conventions

- Files: `kebab-case.ts` for modules, `PascalCase.tsx` for React components.
- Prisma models: `PascalCase` singular (`LearnerSkillState`).
- Database tables: Prisma default mapping unless an ADR says otherwise.
- tRPC routers: `camelCase` + `Router` (`learningRouter`).
- Zod schemas: `camelCase` + `Schema` (`cardGenerationSchema`).
- Env vars: `SCREAMING_SNAKE_CASE`.
- Prompt IDs: `domain.operation.vN` (example: `card-generation.multiple-choice.v1`).
- Cache keys: versioned, colon-separated (see `skills/ai-integration/SKILL.md` and architecture cache notes).

## Database conventions

- Prisma migrations only. Do not hand-edit production schema.
- Foreign keys for relationships.
- Composite uniqueness for user-scoped joins.
- Indexes for lookup, ranking, due-review, and evidence queries.
- Transactions for multi-step learner-state changes.
- Paginate unbounded queries. Avoid N+1.
- Version generated content and evaluations.
- Never auto-reset production data.

See `skills/database/SKILL.md`.

## AI integration conventions

- No provider SDKs in routers, modules’ public APIs, or React components.
- Prompts live in `src/server/ai/prompts/` and are versioned.
- Different models may be used for different operations.
- Record provider, model, prompt version, tokens, cost, latency, retries, and validation result.
- Mock providers in automated tests. Do not require live model calls in CI.
- Never let an LLM response directly mutate learner state.

See `skills/ai-integration/SKILL.md`.

## Testing expectations

- Write tests with the feature, not after a phase dump.
- Unit-test deterministic engines: skill updates, weakness rules, ranking, SRS, cache keys, schemas.
- Integration-test persistence and module workflows with mocked providers.
- E2E the critical learner journeys once the UI exists.
- A feature is not done because a screen renders.

See `skills/testing/SKILL.md`.

## How to use the skills directory

Before implementing a feature:

1. Read this file and `docs/PROJECT_CONTEXT.md`.
2. Read every relevant `skills/<name>/SKILL.md`.
3. Follow those conventions.
4. If you discover a reusable rule, update the skill file.
5. Update `docs/ROADMAP.md` checkboxes.
6. Update `docs/PROJECT_CONTEXT.md` after a significant milestone.
7. Record architectural decisions as numbered ADRs.

Skill index:

| Skill | Use when |
| --- | --- |
| `skills/architecture` | Module boundaries, services, jobs, errors, logging |
| `skills/database` | Schema, Prisma, migrations, transactions |
| `skills/ai-integration` | Providers, prompts, structured output, cost |
| `skills/learning-engine` | Skills, weaknesses, recommendations, SRS |
| `skills/content-generation` | Cards, validation, dedup, difficulty |
| `skills/evaluation` | Scoring, rubrics, evidence |
| `skills/teaching` | Explanations and remediation |
| `skills/exam-preparation` | Goals, IELTS/TOEFL/PTE configs |
| `skills/interview` | Interview sessions and reports |
| `skills/audio` | TTS, STT, pronunciation, storage |
| `skills/notifications` | Reminders and delivery |
| `skills/ui-ux` | Design system and accessibility |
| `skills/testing` | Unit, integration, E2E, mocks |
| `skills/project-context` | Cross-session memory and doc updates |

## Documentation update rules

Update docs when any of the following happen:

- A roadmap item is completed or re-scoped
- A module boundary or provider changes
- A schema concept is added
- A prompt or evaluation contract changes meaning
- A known limitation or blocker appears
- A decision is made that a later agent would otherwise re-litigate

Do not leave `PROJECT_CONTEXT.md` claiming a feature is implemented when it is not.

## Avoiding duplicated implementations

Before adding a service, schema, prompt, or UI pattern:

1. Search the repo for an existing module, registry, or helper.
2. Extend the registry (card types, providers, notification channels) instead of adding conditionals.
3. Keep evaluation, teaching, and recommendation as separate operations.
4. Keep content library, user progress, and attempts as separate models.
5. Do not copy prompt text into multiple files; version the canonical prompt.
6. Do not create a second skill-state update path.

## Implementation workflow

1. Work incrementally.
2. Prefer a working vertical slice.
3. Do not implement later-phase features before their dependencies.
4. Before finishing a phase: typecheck, lint, relevant tests, migration check, UI check, docs update.
5. Never claim an unfinished feature is implemented.
6. Do not commit unless the user asks.

## Definition of done

A feature is complete only when:

- Persistence works
- API works
- Input validation exists
- Authorization is correct
- Business logic lives in the correct module
- UI is functional, with loading and error states
- Relevant tests pass
- Documentation and roadmap are updated
