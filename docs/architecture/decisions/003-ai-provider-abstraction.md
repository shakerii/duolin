# ADR 003: AI provider abstraction

- Status: Accepted
- Date: 2026-12-24

## Context

The product depends on LLMs, embeddings, TTS, and STT. Coupling domain logic to one vendor would make testing, cost control, and later provider changes expensive.

## Decision

All model access goes through provider interfaces and a registry.

- First live LLM/embedding adapter: OpenAI-compatible HTTP API (ADR 012)
- Default automated tests and missing-key local fallback: mock provider
- Models are configured per operation
- Structured outputs are Zod-validated
- Usage, cost, prompt version, and latency are recorded

API keys never reach the client.

## Consequences

- Domain modules call orchestration services, not vendor SDKs.
- Adding Anthropic, Google, or a speech vendor means a new adapter, not a rewrite.
- Capability checks are required because not every provider supports every operation.

## Alternatives considered

- Direct OpenAI SDK calls in services: rejected; untestable and vendor-locked.
- Live models in CI: rejected; costly and flaky.
