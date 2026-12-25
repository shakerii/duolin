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

The live adapter is OpenAI-compatible. Set `AI_PROVIDER=openai`, `OPENAI_API_KEY`, and `OPENAI_BASE_URL` (default `https://api.openai.com/v1`). If the key is missing, the registry falls back to mock.

Card generation prompts live under `src/server/ai/prompts/card-generation/`. Generated cards are coerced for common JSON drift, Zod-validated, quality-checked, and deduplicated before approval.

Short-answer practice uses `evaluation.short-answer.v1` under `src/server/ai/prompts/evaluation/`. Evaluation JSON is coerced for common drift, then Zod-validated. The evaluator does not teach a lesson or choose the next card. Closed card types use deterministic scoring.

Optional weakness interpretation uses `weakness.interpret.v1` under `src/server/ai/prompts/weakness/`. The detector remains deterministic. Interpretation is Zod-validated and cannot change hypothesis status, confidence, or skill state.

Teaching uses `teaching.explain.v1` under `src/server/ai/prompts/teaching/`. The teaching prompt does not re-score the original answer. Explanations are coerced, Zod-validated, and rejected if the practice prompt includes the expected answer. Default explanations use the preferred explanation language.
