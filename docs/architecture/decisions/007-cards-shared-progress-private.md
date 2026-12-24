# ADR 007: Shared cards, private progress

- Status: Accepted
- Date: 2026-12-24

## Context

Personalized learning does not require a private copy of every card. Duplicating content per user would explode storage and destroy reuse.

## Decision

- Card content is library data, shared when appropriate.
- User-specific state lives in `UserCardState`, attempts, evaluations, and review schedules.
- A card is private only when it is explicitly user-generated private content.

## Consequences

- Dedup and semantic reuse operate on the shared library.
- Authorization for private cards is ownership-based.
- Deleting a user must not delete shared approved cards that other learners have used.

## Alternatives considered

- Per-user generated decks: rejected; no reuse, high cost.
- Fully ephemeral generated cards with no library: rejected; no review scheduling or quality control.
