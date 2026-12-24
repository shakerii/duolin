# ADR 005: Evidence before LLM weakness hypotheses

- Status: Accepted
- Date: 2026-12-24

## Context

Weakness detection is the product core. A single LLM prompt that lists weaknesses is not auditable, not stable, and not sufficient for skill-state updates.

## Decision

Separate observed evidence, patterns, hypotheses, skill estimates, and learning decisions.

- Every evaluated attempt appends structured evidence.
- Deterministic rules update skill state and hypothesis status.
- An LLM may interpret complex evidence and propose hypotheses.
- LLM output cannot directly mutate learner state.

## Consequences

- The UI can explain why a weakness exists and which attempts support it.
- Historical evidence is append-only.
- Isolated mistakes cannot confirm a persistent weakness.

## Alternatives considered

- LLM-only weakness lists: rejected; not explainable or reliable.
- Pure manual tagging: rejected; does not scale.
