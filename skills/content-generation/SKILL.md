# Content generation skill

Practical rules for the card library, generation, validation, and reuse.

## When to use

Read this before adding a card type, generating content, or changing library search.

## Card library

Cards are reusable. A card is global unless it is explicitly private user content.

Separate:

- global card content
- user card progress
- user attempts
- user review schedules

Required metadata:

- language, card type, difficulty 0–10
- topics, skills, objectives, goals
- scenario, context, register, instructions
- expected answer or criteria, rubric, explanation, tags
- content version, generation source, validation status

Statuses: `DRAFT`, `VALIDATING`, `APPROVED`, `REJECTED`, `ARCHIVED`.

Only `APPROVED` cards are served to learners.

## Card type registry

Each type must have:

- Zod content schema
- React renderer
- answer input handling
- evaluation strategy
- optional explanation behavior

Initial types: multiple choice, fill in the blank, short Q&A, sentence correction, sentence construction, translation, reading, listening, writing, speaking, pronunciation, vocabulary, scenario roleplay, conversation completion, error identification.

Add a type by registering it. Do not grow a single switch component.

MVP learning slice starts with multiple choice, fill-in-the-blank, and short answer.

The registry lives in `src/server/modules/content/card-types.ts`. Practiceable types currently are multiple choice, fill in the blank, and short answer. React renderers live in `src/components/learning/card-renderers.tsx`. Live models sometimes return option or blank maps instead of arrays; coerce that drift before Zod parsing. Do not publish a card that still fails the registered schema. Public practice payloads must omit expected answers.

## Generation inputs

A generation request includes:

- target language, original language
- objectives, skill, topic, difficulty, goal, card type
- known weaknesses (compact)
- previously used cards / recent scenarios
- diversity and register requirements

Never paste the full learner history into the prompt.

## Generation strategy

On demand only:

1. Search library by metadata
2. Retrieve candidates
3. Filter unsuitable content
4. Rank
5. Reuse when appropriate
6. Generate only if the library lacks a suitable candidate
7. Validate
8. Deduplicate
9. Store approved content
10. Return to the learning engine

Generate small batches when useful. Never generate thousands of cards at signup.

## Validation

AI cards are not published directly.

Check:

- schema
- language correctness
- answer consistency
- difficulty
- objective alignment
- rubric completeness
- ambiguity
- duplicates
- unsafe content

Use deterministic checks first. Use a separate AI quality-check step when needed.

Failed generation must not leave a usable partial card. Persist the job failure.

## Deduplication

### Exact

- Normalize text, whitespace, and punctuation where appropriate
- Hash language + card type + relevant configuration + normalized content

### Semantic

- Embed question, scenario, expected response, objective, and structure
- Search pgvector among approved cards in the same language/type/`embeddingModel` scope

### Learning-pattern

Track recent exposure, scenario similarity, objective repetition, and card-type repetition.

Do not suppress intentional spaced repetition. Redundant new content is not the same as a due review.

## Difficulty calibration

Difficulty is a card property on a 0–10 scale. It is not the learner’s overall level.

A speaking card and a reading card can have different difficulties for the same learner.

Initial difficulty may be estimated. Later, calibrate from observed performance.

## Content cache

Cache validated lookups with keys that include language, objective, topic, difficulty, card type, generation config, and prompt version.

Do not reuse a cached generation when learner-specific requirements materially change.

PostgreSQL remains the source of truth.

## Checklist

- [ ] Library search happened before generation
- [ ] Output passed Zod
- [ ] Duplicate checks ran
- [ ] Status is not `APPROVED` until validation succeeds
- [ ] Prompt version and usage recorded
