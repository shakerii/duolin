# Testing skill

Practical testing rules for Duolin.

## When to use

Read this before adding a feature or changing a deterministic engine.

## Tools

- Vitest: unit and integration
- Playwright: end-to-end
- Mock AI/TTS/STT/notification providers in default automated tests

Do not require live model calls in CI.

## What to unit test

Deterministic logic only:

- skill-state update calculations
- weakness detection rules
- card ranking
- difficulty matching
- spaced repetition intervals
- cache key construction
- Zod schemas
- status derivation thresholds

These tests should be fast and fixture-driven. Prefer table tests for scoring and ranking.

## What to integration test

With a test database and mocked providers:

- card generation persistence
- content deduplication
- answer evaluation → evidence write
- learner-state updates
- notification scheduling idempotency
- provider fallback
- interview session persistence

Assert database outcomes, not just returned DTOs.

## AI evaluation tests

Maintain small benchmark fixtures for:

- card quality
- duplicate detection
- grammar / writing / speaking evaluation
- weakness detection
- teaching quality
- interview evaluation

Use these as regression checks. Prompt changes must be evaluated against fixtures before they replace a version.

Do not treat a single live model sample as proof of consistency.

## End-to-end journeys

When the UI exists, cover at least:

1. Onboarding
2. Original and target languages
3. Multiple learning goals
4. Initial diagnostic
5. Skill profile
6. Recommended card
7. Submit answer
8. Evaluation and explanation
9. Skill-state change

The practice E2E path is `e2e/learn.spec.ts` and now includes evaluation, a teaching explanation, a concept check, and the next review schedule. Weakness detection is covered by detector fixtures and the weaknesses service integration test. Recommendation ranking is covered by `recommend.v2` fixtures and the recommendation service integration test. Exam rubric isolation and unofficial score mapping are covered by evaluation and goals tests. Teaching prompt isolation, schema validation, and persistence are covered by the teaching tests. SRS intervals and notification idempotency are covered by Phase 10 unit and integration tests.
10. Due review
11. Interview session
12. Interview report

E2E tests should use seeded users and mocked or stubbed AI where the environment allows.

## Mocking rules

- Mock at the provider boundary, not by stubbing half the domain.
- Keep mock outputs schema-valid and intentionally invalid cases for validation tests.
- Do not snapshot giant prompt strings unless the snapshot is the point of the test.

## Commands

Once wired:

```bash
pnpm test
pnpm test:e2e
pnpm typecheck
pnpm lint
```

## Definition alignment

A feature without relevant tests is not done. UI existence is not sufficient.

## Checklist

- [ ] Deterministic engine has unit tests
- [ ] Persistence path has an integration test
- [ ] Providers mocked
- [ ] Invalid AI output case covered
- [ ] Roadmap/docs updated if test scope changed
