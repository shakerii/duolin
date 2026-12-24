# ADR 006: On-demand content generation

- Status: Accepted
- Date: 2026-12-24

## Context

Generating thousands of cards at signup is expensive, hard to validate, and usually mismatched to the learner’s actual next need.

## Decision

Generate content on demand after searching the shared library.

1. Search and rank existing approved cards
2. Reuse when suitable
3. Generate only when the library lacks a candidate
4. Validate, deduplicate, then approve

New users receive a diagnostic, not a bulk content dump.

## Consequences

- Library quality compounds over time.
- Generation jobs stay small and observable.
- Dedup and cache keys must include prompt/config versions.

## Alternatives considered

- Pre-generate a large private deck per user: rejected; costly and not reusable.
- Always generate fresh cards: rejected; ignores reuse and cost.
