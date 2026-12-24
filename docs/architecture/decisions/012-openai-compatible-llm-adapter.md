# ADR 012: OpenAI-compatible LLM adapter

- Status: Accepted
- Date: 2026-12-24

## Context

ADR 003 requires a live OpenAI adapter behind the LLM provider interface. Local development uses an OpenAI-compatible gateway rather than the public OpenAI host.

## Decision

- Implement `OpenAILLMProvider` in `src/server/ai/providers/`.
- Call the OpenAI-compatible Chat Completions and Embeddings HTTP APIs with `fetch`.
- Read the API key, model names, and base URL from server env.
- Default `OPENAI_BASE_URL` to `https://api.openai.com/v1`. Compatible gateways can override it.
- Keep the mock provider for tests, missing keys, and `AI_PROVIDER=mock`.
- Force the mock provider when `NODE_ENV=test` so CI never makes live model calls.

## Consequences

- Domain code still depends on `LLMProvider`, not a vendor SDK.
- Switching between the compatible gateway and official OpenAI is an env change.
- Usage-row persistence for generation landed in Phase 5. Evaluation usage logging lands with Phase 6.

## Alternatives considered

- Official OpenAI SDK: viable, but unnecessary for the current Chat Completions and Embeddings calls.
- Live provider calls in default tests: rejected by ADR 003.
