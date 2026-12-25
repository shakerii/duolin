# Database overview

PostgreSQL is the source of truth. Prisma owns schema and migrations. pgvector supports semantic card search.

## Design rules

- Relational fields for anything queried or joined
- JSON only for flexible documents (card payloads, rubrics, traces)
- Append-only attempts and evidence
- Current skill state plus history tables
- Shared cards, per-user progress

## Local development

Docker Compose runs Postgres with pgvector on host port 5433 and Redis on host port 6380.

```bash
docker compose up -d
pnpm db:migrate
pnpm db:seed
```

`pnpm db:seed` upserts languages, skills, objectives, goals, topics, the diagnostic card bank, and the practice card bank. It does not reset learner data.

Never reset production data from application scripts.

## Schema

Phase 2 migrates the full learner-intelligence model. Phase 3 adds `LearnerProfile.onboardingStep` for first-run progress. Phase 5 uses the existing `Card` embedding column for semantic duplicate search. Phase 6 stores practice attempts, versioned evaluations, and `UserCardState` exposure. Phase 8 persists `LearningRecommendation` rows. See [schema.md](schema.md) and `skills/database/SKILL.md`.

## Helpers

- `src/server/db/create-prisma-client.ts` — Prisma 7 client for the app, seed, and tests
- `src/server/db/pagination.ts` — default/max page sizes and cursor args
- `src/server/db/transaction.ts` — `withTransaction` for multi-row writes
