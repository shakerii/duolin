# ADR 010: Learner profile and reference catalogs

- Status: Accepted
- Date: 2026-12-24

## Context

Phase 2 adds the learner-intelligence schema. Better Auth owns the `user` table shape, while Duolin needs independent language preferences, a hierarchical skill taxonomy, and data-driven goals and topics.

PostgreSQL unique constraints treat `NULL` values as distinct, so optional `languageId` cannot uniquely identify global learning objectives.

## Decision

- Keep Better Auth identity tables unchanged in shape. Store learner preferences on a 1:1 `LearnerProfile`.
- Keep native, explanation, and interface languages independent of target `UserLanguage` rows.
- Share the skill taxonomy globally. Attach language-specific criteria through `LearningObjective.languageCode`, using `"*"` for global objectives.
- Keep canonical reference catalogs in `src/server/modules/catalog/` and seed them with idempotent upserts.
- Put numeric range checks in SQL migrations because Prisma does not model `CHECK` constraints.

## Consequences

- Auth wiring in Phase 3 can follow Better Auth's Prisma adapter without moving preference columns onto `user`.
- Later catalog APIs and seeds share one source of truth.
- Fresh databases need both `pnpm db:migrate` and `pnpm db:seed`.

## Alternatives considered

- Extra preference columns on `user`: rejected to keep the Better Auth table stable.
- Nullable `languageId` uniqueness for objectives: rejected because PostgreSQL would allow duplicate global rows.
- Hardcoded catalogs only in `prisma/seed.ts`: rejected because later modules would duplicate the same lists.
