# AI integration skill

Practical rules for providers, prompts, cost, and observability.

## When to use

Read this before adding a model call, prompt, embedding, or provider adapter.

## Provider abstraction

Business logic depends on interfaces, not vendor SDKs.

Required capabilities:

- `LLMProvider.generateText`
- `LLMProvider.generateStructured`
- `LLMProvider.generateEmbedding`
- `TTSProvider.synthesize`
- `STTProvider.transcribe`

Rules:

- Adapters live in `src/server/ai/providers/`.
- A registry selects provider + model by operation type.
- Capability checks are explicit. Do not assume every provider can embed, speak, or return JSON schema output.
- First live adapter: OpenAI-compatible HTTP API. Tests and missing-key local fallback: mock provider.
- Configure `OPENAI_BASE_URL` for official OpenAI or a compatible gateway. Default: `https://api.openai.com/v1`.
- API keys stay on the server. Never expose them through tRPC or `NEXT_PUBLIC_*`.
- `getLLMProvider()` returns mock whenever `NODE_ENV=test`.
- Structured generation and embeddings return provider, model, and token metadata so `AIUsage` can be recorded.
- Mock structured generation returns schema-valid placeholder cards for registered generation prompt IDs, a schema-valid evaluation object for `evaluation.short-answer.v1`, a schema-valid interpretation for `weakness.interpret.v1`, and a schema-valid explanation for `teaching.explain.v1`.
- Live evaluation output is coerced for common JSON drift, then Zod-validated. Failed evaluation leaves the attempt `SUBMITTED` so the raw answer can be retried.

## Model selection

Configure models per operation, not globally.

Suggested split:

- cheap/fast model: simple card drafts, lightweight classification
- strong model: open writing/speaking evaluation, interview follow-ups, teaching
- embedding model: semantic dedup
- speech models: TTS/STT

Document the chosen model in config, not scattered string literals.

## Structured outputs

- Every structured operation has a Zod schema in `src/server/ai/schemas/`.
- Parse and validate before any domain write.
- On validation failure: retry once if the failure looks like format drift, then fail the job. Do not coerce invalid output into domain state.
- Keep learner-facing text separate from internal evaluator fields.

## Prompt management

- Prompts live in `src/server/ai/prompts/<domain>/`.
- Each prompt has an id and version (`evaluation.short-answer.v1`).
- Persist `PromptVersion` metadata.
- System instructions and user content are separated.
- User text, transcripts, and card answers are untrusted. Wrap them in explicit delimiters. Never concatenate them into the system prompt.
- Do not put prompts in React components or tRPC routers.
- Do not send the entire learner history. Build a compact context object.

## Token and cost management

- Prefer library reuse over generation.
- Cap context: recent relevant evidence, active weaknesses, current goal, unused recent scenarios.
- Record input tokens, output tokens, and estimated cost on `AIUsage`.
- Use smaller models for operations that do not need deep reasoning.
- Batch only small generation sets. Never pre-generate thousands of cards for a new user.

## Retry policies

- Retry transient provider errors with bounded exponential backoff.
- Do not retry validation failures indefinitely.
- Time out each provider call.
- Fallback to a secondary model only if the operation’s capability and quality bar allow it.
- Jobs must be idempotent across retries.

## AI observability

For every call, record:

- operation type
- provider and model
- prompt version
- latency
- tokens and estimated cost
- success/failure
- retry count
- schema validation result

Prompt changes must not silently rewrite the meaning of historical evaluations. Store prompt version and rubric version on the evaluation row.

## Local and test behavior

- If no provider key is configured, use the mock provider and make that visible in logs.
- Automated tests always mock providers.
- Live-model tests, if added later, are opt-in and excluded from default CI.

## Checklist

- [ ] No vendor SDK outside `providers/`
- [ ] Prompt versioned
- [ ] Zod schema validates output
- [ ] Usage row written
- [ ] User content isolated from system instructions
- [ ] Failure path does not persist partial usable content
