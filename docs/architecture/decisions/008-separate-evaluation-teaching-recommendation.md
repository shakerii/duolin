# ADR 008: Separate evaluation, teaching, and recommendation

- Status: Accepted
- Date: 2026-12-24

## Context

A single “AI tutor” prompt that scores, explains, and chooses the next item is hard to test, version, and trust. It also mixes attempt score, skill estimate, and review priority.

## Decision

Keep three operations:

- Evaluation: what happened on this attempt
- Teaching: how to help the learner understand the concept
- Recommendation: what to practice next

Recommendation v1 is deterministic. Teaching and open evaluation may use LLMs, with separate versioned prompts and schemas.

## Consequences

- Each operation can be tested and observed independently.
- Prompt changes in teaching do not silently change scores.
- The learn UI can show evaluation first, then optional teaching, then the next recommended activity.

## Alternatives considered

- One combined tutor prompt: rejected; untestable and conflates responsibilities.
- LLM recommendation on every card: rejected; unnecessary cost and instability.
