# ADR 002: Multidimensional skill model

- Status: Accepted
- Date: 2026-12-24

## Context

Learners have uneven abilities. A single CEFR ladder cannot represent strong technical vocabulary with weak spontaneous speaking, or good reading with poor pronunciation.

## Decision

Core progression uses a hierarchical skill taxonomy and per-user, per-language, per-skill estimates:

- `estimatedAbility` 0–100
- `confidence` 0–1
- evidence-backed status

CEFR and exam bands may be shown as optional external mappings. They do not control recommendations or unlocking.

## Consequences

- UI must present multiple skill dimensions, not one level.
- Diagnostic and practice refine estimates over time.
- Scores must be labeled as estimates until externally validated.

## Alternatives considered

- CEFR as the main ladder: rejected; it hides uneven skills.
- Single overall fluency score: rejected; it cannot drive targeted practice.
