# ADR 020: Exam preparation and learning goals

- Status: Accepted
- Date: 2026-12-26

## Context

Phase 4 stored data-driven goals, and Phase 8 already used exam categories in recommendation. Rubrics still treated every exam goal as one unofficial flag, IELTS/TOEFL/PTE shared the same practice dimensions, and `/goals` was only a selection form. The product must keep concurrent goals, version exam configs, and never claim official scores.

## Decision

- Goal and exam structures live in versioned `GoalFrameworkConfig` rows. Catalog configs are seeded from `src/server/modules/catalog/goal-frameworks.ts`. A later official format change adds a new version; historical evaluations keep the config they used.
- IELTS, TOEFL, PTE, and Cambridge keep distinct section structures, timing notes, short-answer rubrics, and unofficial score mappings: IELTS half-bands 0–9, TOEFL totals 0–120, PTE scores 10–90, Cambridge practice scale 80–230.
- Custom goals use the same framework architecture. Saving a custom rubric supersedes the previous version instead of mutating it.
- Evaluation selects the highest-priority matching exam framework when card skills overlap that goal. Combined non-exam goals influence notes and ranking; they do not blend two exam scoring systems into one rubric.
- Multiple active goals influence recommendation (`recommend.v2` combined-goal bonus), generation context, and evaluation notes. A goal influences practice; it does not exclude other useful cards.
- `/goals` is a dashboard: skill coverage, related weaknesses, recent practice, framework version, and unofficial estimates. Dashboard goal figures use the same mapping and disclaimer.
- Attempt scores stay 0–1 activity results. Mapped exam figures are unofficial practice estimates derived from linked skill estimates, not official exam scores.

## Consequences

- Full timed exam papers, listening audio, and spoken exam tasks remain later work.
- Time constraints are stored and shown; practice cards are not yet timed exam simulations.
- Recommendation ranking version is now `recommend.v2`. Existing `recommend.v1` rows are superseded on the next ranked decision.
- History remains unavailable as a dedicated page.

## Alternatives considered

- One shared exam band for IELTS, TOEFL, and PTE: rejected by the exam-preparation skill.
- Hardcoding exam rubrics in Learn UI conditionals: rejected; goals stay data-driven.
- Mapping each practice attempt directly to an official-looking exam score: rejected; unofficial estimates belong on the goals dashboard and stay labeled as estimates.
