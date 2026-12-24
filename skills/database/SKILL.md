# Database skill

Practical Prisma and PostgreSQL rules for Duolin.

## When to use

Read this before changing `prisma/schema.prisma`, writing migrations, seeds, or queries.

## Prisma conventions

- Schema lives in `prisma/schema.prisma`.
- Client singleton lives in `src/server/db`.
- Use `@default(cuid())` or `uuid` consistently. Prefer `cuid()` unless an ADR changes it.
- Use `DateTime` with `@default(now())` and `@updatedAt` where the row mutates.
- Enums for closed status sets (`CardStatus`, `WeaknessStatus`, `LearnerSkillStatus`).
- Map JSON only for truly flexible payloads (rubric documents, generation traces). Queryable fields stay relational.
- After schema edits: create a named migration. Do not use `db push` for shared/production workflow.

## Schema design

Core aggregates:

- Identity: `User`, Better Auth session/account tables
- Preferences: `Language`, `UserLanguage`, `LearningGoal`, `UserLearningGoal`, `Topic`, `UserTopicPreference`
- Taxonomy: `Skill`, `LearningObjective` (parent/child)
- Content: `Card`, `CardSkill`, `CardTopic`, `CardGoal`
- Practice: `CardAttempt`, `Evaluation`
- Intelligence: `LearnerSkillState`, `SkillEvidence`, `WeaknessHypothesis`, `SkillStateHistory`
- Memory: `UserCardState`, `ReviewSchedule`
- Ops: `Notification`, `NotificationPreference`, `ContentGenerationJob`, `PromptVersion`, `AIUsage`
- Interview/audio: `InterviewSession`, `InterviewMessage`, `InterviewEvaluation`, `AudioAsset`

Principles:

- Cards are library content. They do not belong to a user unless `visibility = PRIVATE` and `ownerUserId` is set.
- Attempts and evaluations are append-only history.
- Evidence is append-only. Never overwrite a historical evidence row.
- Skill state is the current snapshot; history tables record transitions.

## Relations and indexes

Add indexes for:

- `LearnerSkillState(userId, languageId, skillId)` unique
- `SkillEvidence(userId, languageId, skillId, createdAt)`
- `WeaknessHypothesis(userId, languageId, status)`
- `ReviewSchedule(userId, nextReviewAt)`
- `Card(languageId, cardType, difficulty, status)`
- `UserCardState(userId, cardId)` unique
- content hash uniqueness scoped by language + card type

Use composite unique constraints instead of application-only uniqueness.

## Migrations

- One migration per coherent schema change.
- Name migrations after the intent: `add_learner_skill_state`.
- Enable required extensions (`vector`) in migrations, not by hand on production.
- Review generated SQL before applying.
- Seed separately from migrate. Seeds must be idempotent.

Commands (once the app exists):

```bash
pnpm db:migrate
pnpm db:seed
pnpm db:studio
```

Never run a reset against production. Local reset is allowed only with explicit developer intent.

## Transactions

Use a transaction when a single user action writes multiple dependent rows, for example:

- submit answer → attempt + evaluation + evidence
- skill-state update → state + history + weakness counters
- approve card → card status + embeddings + generation job

Keep transactions short. Do not call external LLM APIs inside a transaction. Generate first, validate, then persist.

## PostgreSQL-specific features

- `pgvector` for semantic card similarity. Store embeddings on approved cards.
- Use `timestamptz` semantics via Prisma `DateTime`.
- Prefer partial indexes later for “due reviews” if query plans need them.
- Use `JSONB` with care; add expression indexes only when a real query needs them.

## Data integrity

- Foreign keys on all relations.
- Cascade deletes only for owned child rows (messages of a session). Do not cascade-delete shared cards when a user is deleted; detach ownership and delete private data per retention policy.
- Paginate lists (`take` + cursor). Default page sizes belong in server code.
- Avoid N+1: include only what the use case needs.
- Soft-archive content (`ARCHIVED`) instead of hard-deleting approved library cards that have attempts.

## Query checklist

- [ ] Authorization filter uses session user id
- [ ] Unbounded collections are paginated
- [ ] Multi-write path uses a transaction
- [ ] New lookup path has an index
- [ ] Migration exists
- [ ] Seed still runs on a fresh database
