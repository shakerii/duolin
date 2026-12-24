# AI overview

AI is used for generation, open-ended evaluation, teaching, interview turns, and optional hypothesis interpretation.

AI is **not** used as the source of truth for learner state.

## Boundaries

```text
domain module → AI orchestration → provider registry → adapter
                              ↘ Zod schema validation
                              ↘ usage logging
```

Prompts: `src/server/ai/prompts/`
Schemas: `src/server/ai/schemas/`
Providers: `src/server/ai/providers/`

## Operations and models

Configure models per operation. Typical split:

- cheaper model for simple drafts
- stronger model for evaluation, teaching, interviews
- embedding model for semantic dedup
- speech models for TTS/STT

## Safety

- System prompts stay separate from user content
- User answers and transcripts are untrusted
- Invalid structured output is rejected
- Failed generation does not publish cards

## Cost

Search the library before generating. Send compact learner context. Log tokens and estimated cost.

## Testing

Default tests mock providers. Live calls are opt-in.
