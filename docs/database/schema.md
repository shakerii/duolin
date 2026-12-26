# Domain schema

PostgreSQL is the source of truth. Prisma owns migrations. This document describes the Phase 2 learner-intelligence model.

## Identity

Better Auth tables: `user`, `session`, `account`, `verification`.

`LearnerProfile` is 1:1 with `user` and stores:

- native language
- explanation language
- interface language
- preferred dialect
- timezone
- onboarding step (`onboardingStep`, default 0)
- onboarding completion timestamp

A profile row is created when a user signs up. Incomplete profiles are redirected to `/onboarding`. Completion writes `onboardingCompletedAt` after languages, goals, and the diagnostic.

Target languages live in `UserLanguage`. Native language is not assumed to equal explanation or UI language.

## Preferences and catalogs

| Model | Role |
| --- | --- |
| `Language` | Seeded language catalog |
| `LearningGoal` / `UserLearningGoal` | Data-driven goals, including custom user goals |
| `GoalSkill` | Skills a catalog goal emphasizes |
| `GoalFrameworkConfig` | Versioned goal/exam structure, rubrics, activity types, timing, and unofficial score mapping |
| `Topic` / `UserTopicPreference` | Catalog and custom topics with per-language priority |

Canonical seed lists live in `src/server/modules/catalog/`. `pnpm db:seed` upserts them and is safe to re-run.

## Taxonomy

`Skill` is hierarchical. `languageId` is null for shared skills.

`LearningObjective` belongs to a skill. `languageCode` is `"*"` for global objectives or an ISO language code for language-specific ones. Unique key: `(skillId, slug, languageCode)`.

## Content and practice

Cards are library content. Queryable fields are relational: language, type, difficulty 0–10, status, visibility, content hash. Type-specific payloads, expected answers, and rubrics are JSON.

Join tables: `CardSkill`, `CardTopic`, `CardGoal`, `CardObjective`.

Exact-duplicate uniqueness: `(languageId, cardType, contentHash)`. Generated cards hash normalized language, type, instructions, scenario, content, and expected answer. Semantic duplicate search uses `Card.embedding` and `embeddingModel`.

Private cards require `ownerUserId`. Shared cards survive user deletion; ownership is detached.

`DiagnosticSession` identifies resumable diagnostics and stores `currentIndex`, `itemLimit`, and the selected item `plan`. `CardAttempt.kind` distinguishes diagnostic, practice, review, and interview attempts. Diagnostic attempts require `diagnosticSessionId`. Practice attempts store `rawAnswer`, `hintUsed`, and `attemptScore`.

`Evaluation` is versioned per attempt. Attempt score stays on the attempt; skill estimates live elsewhere. Practice evaluations record evaluator kind, provider, model, prompt version, rubric version, evaluation logic version, optional `goalFrameworkConfigId`, and the goal ids that influenced scoring. `UserCardState` tracks per-user exposure, last score, and suspension. After Phase 10 practice evaluation, `ReviewSchedule` stores the next review, interval, recall quality, algorithm version, and suspension.

## Learner intelligence

`LearnerSkillState` is unique per `(userId, languageId, skillId)` and stores ability 0–100, confidence 0–1, status, and trend.

`SkillEvidence` is append-only. Re-evaluation writes new rows and may set `supersededById`. Historical evidence is not overwritten. Each row stores skill, type, observed behavior, polarity, modality, severity, evaluator confidence, hint use, assistance level, score, difficulty, attempt, context, and evaluation version.

`SkillStateHistory` records skill-state transitions.

`WeaknessHypothesis` tracks suspected through resolved states. `objectiveKey` is the objective id or `""` so one hypothesis exists per user/language/skill/objective. Transitions and supporting evidence are stored separately. Detector version is stored on the hypothesis. Optional interpretation JSON cannot change status or confidence.

`LearningRecommendation` stores each next-card decision: optional card, target skill/topic/objective, reason, expected benefit, ranking factors, ranking version, generation flag, and local recommended date. Status is `ACTIVE`, `CONSUMED`, or `SUPERSEDED`. Source is `RANKED`, `MANUAL`, or `FALLBACK`.

`TeachingSession` is unique per `(userId, attemptId)` and stores the identified objective, mistake type, strategy, explanation language, opened timestamp, and understanding state. `TeachingExplanation` is versioned per session and stores the structured payload, request context, prompt version, provider, and model. `TeachingPracticeCheck` stores the concept-check prompt and accepted answers on the server, plus the learner response and understood signal.

## Memory, ops, interview, audio

- `UserCardState` and `ReviewSchedule` keep progress and due reviews off the card record. `srs.v1` stores ease in `ReviewSchedule.difficulty`.
- `Notification` uses a unique idempotency key and optional `readAt` for the in-app inbox. Preferences include timezone, quiet hours, channels, and reminder-type opt-outs.
- `ContentGenerationJob`, `PromptVersion`, and `AIUsage` record generation and provider cost/latency.
- Interview sessions store messages and versioned unofficial reports.
- `AudioAsset` stores storage keys, not audio bytes.

## Integrity rules

- Foreign keys on relations
- Composite uniqueness for user-scoped joins
- Indexes for skill evidence, due reviews, card library lookup, and notification delivery
- Check constraints for difficulty, ability, confidence, and private-card ownership
- User-owned rows cascade with the user; shared cards and taxonomy do not
- Evidence source FKs set null if a source row is removed, so append-only evidence is not blocked by cleanup

List APIs added in later phases must paginate with `src/server/db/pagination.ts`. Multi-row learner-state writes must use `withTransaction`.

## Commands

```bash
pnpm db:migrate
pnpm db:seed
```

Never reset production data from application scripts.
