# Database overview

PostgreSQL is the source of truth. Prisma owns schema and migrations. pgvector supports semantic card search.

## Design rules

- Relational fields for anything queried or joined
- JSON only for flexible documents (rubrics, traces)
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

Never reset production data from application scripts.

## Phase notes

Phase 1 may ship a minimal schema so the app can boot.
Phase 2 adds the full learner-intelligence model and seed taxonomy.

See `skills/database/SKILL.md` for conventions.
