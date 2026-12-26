# Architecture skill

Practical rules for the Duolin modular monolith.

## When to use

Read this before adding a module, router, job, cache, or cross-cutting concern.

## Application architecture

Duolin is one deployable application with clear internal boundaries:

- `src/app` — routing and page composition only
- `src/components` — presentation
- `src/server/api` — tRPC transport
- `src/server/modules` — domain logic
- `src/server/ai` — providers, prompts, structured schemas
- `src/server/jobs` — queues, workers, schedulers
- `src/server/db` — Prisma client and transaction helpers
- `src/server/cache` — Redis helpers
- `src/server/storage` — audio/file storage

Do not introduce microservices. If a concern needs isolation, first give it a module and a worker queue.

## Module boundaries

Each domain module owns its use cases:

- `users`, `languages`, `goals`, `topics`, `skills`, `weaknesses`
- `assessments`, `content`, `learning`, `evaluation`, `teaching`, `recommendation`, `reviews`
- `interviews`, `notifications`, `audio`

A module may call another module’s public service. It must not import another module’s Prisma queries or internal helpers.

Auth session resolution lives in `src/server/auth.ts` and `src/server/auth/session.ts`. Learner onboarding state lives in `src/server/modules/users/`. Routers must not read cookies themselves.

Forbidden:

- UI → Prisma
- tRPC router → prompt string
- Evaluator → skill-state mutation without going through learner-intelligence rules
- Card component → reminder interval constants

## Dependency rules

Allowed direction:

```text
app/components → tRPC client
tRPC routers → module services
module services → repositories, AI orchestration, cache, jobs
AI orchestration → providers
workers → module services
```

Disallowed:

- modules → React
- providers → domain modules
- circular module imports

If two modules need shared types, put the types in the owning domain or `src/types`, not in a junk `utils` pile.

## Service and repository patterns

- Service: use-case orchestration, authorization already done, validation of domain rules.
- Repository: Prisma access for one aggregate. No business ranking or scoring.
- Registry: card types, AI providers, notification channels.
- Do not create a generic “god service”.
- Do not wrap every Prisma call in a repository if the module is still tiny; add the repository when queries start leaking into services.

## Error handling

- Validate inputs at the router with Zod.
- Throw typed domain errors (`NOT_FOUND`, `FORBIDDEN`, `CONFLICT`, `VALIDATION`, `PROVIDER_UNAVAILABLE`).
- Map domain errors to tRPC errors in one place.
- UI shows recoverable messages. Do not leak provider payloads or stack traces.
- Failed AI generation must not persist a usable card.

## Logging

Log operational metadata:

- request/job id
- user id (not email unless needed for auth debugging)
- operation, provider, model, prompt version
- latency, token counts, validation result

Do not log:

- raw prompts containing unnecessary personal content
- full learner answers in info-level production logs
- API keys or session tokens

## Background job architecture

Use BullMQ + Redis.

Queues (create as needed, do not pre-create empty unused queues without a worker):

- `content-generation`
- `evaluation`
- `audio-processing`
- `notifications`
- `learner-state`

Rules:

- HTTP handlers enqueue long AI work; they do not block on multi-step generation. If Redis enqueue fails, generation may run inline as a fallback.
- Short-answer practice evaluation currently runs inline on submit so the learner receives feedback in the same request. Usage rows are still recorded. A dedicated evaluation worker can be added later without changing the evaluation module contract.
- Teaching explanations currently run inline when the learner requests them after evaluation. Usage rows are still recorded.
- Notification delivery uses the `notifications` queue. If enqueue fails, rows stay pending and the worker sweep delivers due notifications.
- The `content-generation` worker calls `processContentGenerationJob`. The `notifications` worker delivers reminders and runs the due-notification sweep.
- Jobs are idempotent. Use a stable job id or idempotency key.
- Workers call the same domain services as HTTP, not a second implementation.
- Retries must be safe. Persist job status on `ContentGenerationJob` or equivalent.
- Keep worker entrypoint separate: `pnpm worker`.

## Caching

Redis is an acceleration layer.

Categories:

- content lookup
- learner context summary
- TTS asset metadata (never audio bytes)

Rules:

- Cache only validated content.
- Version cache keys with prompt/schema versions.
- Invalidate learner cache after skill, goal, or weakness changes.
- Use request coalescing for identical in-flight generations.

## Checklist before merging a structural change

- [ ] Boundary matches an existing module or a new documented module
- [ ] No prompt in a router or component
- [ ] No learner-state write from raw AI JSON
- [ ] Long work is async when it can exceed a normal request
- [ ] ADR added if a previous decision changed
