# ADR 015: Card execution and answer evaluation

- Status: Accepted
- Date: 2026-12-24

## Context

Phase 6 must let learners complete practice cards and receive structured evaluation. Teaching, adaptive recommendation, weakness hypotheses, and spaced repetition still belong to later phases. Live models also return slightly drifted evaluation JSON, such as string evidence instead of arrays.

## Decision

- Practice execution lives in `src/server/modules/learning/`. Evaluation lives in `src/server/modules/evaluation/`. Routers only validate and authorize.
- The Learn UI uses a card renderer registry for multiple choice, fill in the blank, and short answer. Public practice payloads omit expected answers.
- Closed card types use deterministic scoring. Short answers use a versioned LLM prompt, coerced for common JSON drift, then Zod-validated. Unassessable dimensions such as pronunciation are omitted.
- Persist the raw answer, evaluation contract, evaluator kind, model, prompt version, and rubric version. Attempt score stays on the attempt and is shown separately from the skill estimate.
- After a validated evaluation, append `PRACTICE_ATTEMPT` evidence and update skill state through the existing skills-module path. Do not create weakness hypotheses or review schedules yet.
- Until Phase 8, Learn resumes an open practice attempt or selects the least-exposed approved practiceable library card that has at least one skill. Explore can open a specific practiceable card.
- Seed a small approved practice bank tagged `practice` for every catalog language.
- Concurrent start requests are serialized with a transaction advisory lock so one learner has at most one open practice attempt per language.
- Short-answer evaluation currently runs inline on submit so the learner receives feedback in the same request. Usage rows are still recorded.

## Consequences

- Diagnostic evaluation remains the Phase 4 deterministic v1 path.
- Teaching explanations, recommended next cards, and due-review scheduling stay unavailable.
- History remains unavailable until a later phase, even though attempts are stored.
- Live evaluation failures leave the attempt `SUBMITTED` with the raw answer so evaluation can be retried.

## Alternatives considered

- Combined tutor prompt that scores and teaches: rejected by ADR 008.
- Client-side scoring: rejected; answers and expected keys stay on the server.
- Waiting for the Phase 8 recommendation engine before any practice: rejected; a library fallback is enough for this slice.
