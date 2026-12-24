# ADR 013: Learner profile and initial diagnostic

- Status: Accepted
- Date: 2026-12-24

## Context

Phase 4 must capture independent language preferences, data-driven goals and topics, and a first skill estimate. The card library and full evaluation pipeline belong to later phases. Audio also lands later, but the diagnostic still has to sample speaking and listening.

## Decision

- Extend the existing `/onboarding` route with welcome, languages, goals, topics, and diagnostic steps. Completion still lives on `LearnerProfile`.
- Keep native, explanation, interface, and target languages independent.
- Seed a small approved diagnostic card bank tagged `diagnostic`. This is assessment content, not the Phase 5 generation pipeline.
- Evaluate diagnostic answers with deterministic v1 scoring. Closed items use exact option match. Open items use length and keyword coverage.
- Persist diagnostic work as `DiagnosticSession` plus `CardAttempt.kind = DIAGNOSTIC`. Evidence is append-only and skill state updates go through one skills-module path.
- Until Phase 13, listening items show transcripts and speaking items collect written responses. Pronunciation is not scored.
- Users who already completed the Phase 3 onboarding shell keep dashboard access and can finish profile fields from Settings and Goals.

## Consequences

- New users cannot skip onboarding, and incomplete diagnostics resume from the stored session plan.
- Phase 5 still owns library search, generation, validation, and deduplication.
- Phase 6 still owns the full evaluation contract and learner-facing practice feedback.
- Skill numbers on the Skills page are labeled as estimates.

## Alternatives considered

- Generating diagnostic items with an LLM at signup: rejected; Phase 5 owns generation and validation.
- Blocking Phase 3 users from the dashboard until they finish a diagnostic: rejected so existing local accounts stay usable.
- Waiting for TTS/STT before sampling listening and speaking: rejected; a text diagnostic is enough for a first estimate if the limitation is explicit.
