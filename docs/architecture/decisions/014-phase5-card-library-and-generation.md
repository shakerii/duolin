# ADR 014: Card library and on-demand generation

- Status: Accepted
- Date: 2026-12-24

## Context

Phase 5 needs a shared, validated card library and on-demand generation. Phase 6 still owns practice execution and the full evaluation pipeline. Live models also return slightly drifted JSON, such as option maps instead of arrays.

## Decision

- Register every card type with Zod content and answer schemas in `src/server/modules/content/card-types.ts`. Generation currently supports multiple choice, fill in the blank, and short answer.
- Serve only `APPROVED` cards. Shared cards are visible to every learner; private cards require ownership.
- Search the library before generating. If suitable approved cards exist, reuse them. Otherwise enqueue a small batch of at most three cards on `content-generation`.
- Validate generated cards with Zod, deterministic quality checks, and an AI quality-check step for live providers. Coerce common structured-output drift before schema parsing.
- Detect exact duplicates with a normalized content hash and semantic duplicates with pgvector, scoped by language, card type, and embedding model.
- Persist failed jobs without publishing the failed card. Earlier cards in a successful partial batch may remain approved.
- Record prompt versions and `AIUsage` for generation, quality check, and embedding calls.
- Expose the library on `/explore`. Practice stays unavailable until Phase 6.

## Consequences

- The worker process must be running for queued generation.
- Tests inject mock providers and never call a live model.
- Semantic search does not mix embeddings from different models.

## Alternatives considered

- Generating cards inline in the HTTP request: rejected except as a queue-unavailable fallback.
- Publishing cards before validation: rejected.
- Treating diagnostic cards as a separate store: rejected; they remain approved library cards tagged `diagnostic`.
