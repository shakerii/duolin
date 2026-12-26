# Project context

Snapshot for coding agents. Update after every significant milestone.

Last updated: 2026-12-26

## What this is

Duolin is a new adaptive language-learning platform. The repository started empty. The product core is learner intelligence: evidence, skill estimates, weaknesses, and explainable recommendations.

## What has been implemented

- Project knowledge system: `AGENTS.md`, `docs/ROADMAP.md`, `skills/*/SKILL.md`, ADRs 001–020
- Supporting docs under `docs/product`, `docs/ai`, `docs/database`, `docs/api`
- Runnable foundation:
  - Next.js App Router shell (landing, dashboard, unavailable feature pages)
  - tRPC health endpoint and protected ping that fails closed
  - Prisma 7 + PostgreSQL with pgvector
  - Redis + BullMQ worker skeleton
  - Mock LLM provider and provider interfaces
  - Local storage helper
  - Vitest unit tests
  - Playwright specs wired to system Chrome
- Phase 2 domain persistence:
  - Full learner-intelligence schema, FKs, indexes, uniqueness, and numeric checks
  - Idempotent seed for 14 languages, 40 skills, 10 objectives, 14 goals, 14 goal frameworks, 15 topics
  - Pagination and transaction helpers
  - Catalog and seed tests
- Phase 3 authentication and onboarding shell:
  - Better Auth email/password with Prisma adapter and httpOnly session cookies
  - Sign-up, sign-in, sign-out UI
  - Session-derived tRPC identity; client user IDs are ignored
  - Next.js `proxy.ts` plus layout checks for app, auth, and onboarding routes
  - `LearnerProfile` created on sign-up; incomplete users are redirected to `/onboarding`
- OpenAI-compatible LLM adapter:
  - Chat Completions, JSON structured output, and embeddings
  - Configurable `OPENAI_BASE_URL` (default `https://api.openai.com/v1`)
  - Mock fallback when the key is missing; tests always use mock
- Phase 4 learner profile and diagnostic:
  - Independent native, explanation, interface, and target language preferences
  - Data-driven goals, custom goals, topic catalog, custom topics, and topic priority
  - Hierarchical skill taxonomy and language-specific objective APIs
  - Deterministic skill-state updates and status derivation
  - Resumable 8-item diagnostic across speaking, writing, reading, and listening
  - Diagnostic attempts stored as `CardAttempt.kind = DIAGNOSTIC` with append-only evidence
  - Initial `LearnerSkillState` rows after diagnostic completion
  - Settings, Goals, and Skills pages for the profile slice
- Phase 5 card library and generation:
  - Card type registry with Zod schemas
  - Paginated Explore library search by language, type, skill, topic, and difficulty
  - On-demand generation after library search, small batches of at most 3
  - Runtime validation, deterministic quality checks, and live AI quality check
  - Exact hash and pgvector semantic duplicate detection
  - Prompt versions and AI usage rows for generation operations
  - Failed generation jobs do not publish the failed card
- Phase 6 card execution and evaluation:
  - Learn UI with a renderer registry for multiple choice, fill in the blank, and short answer
  - Public practice payloads omit expected answers
  - Closed types scored deterministically; short answers evaluated by a versioned LLM prompt, coerced, then Zod-validated. Coercion also clips oversized evidence and feedback to the contract limits so live-model drift does not fail the whole evaluation.
  - Raw answers, evaluations, evaluator versions, and `PRACTICE_ATTEMPT` evidence persisted
  - Skill estimates updated through the existing skills-module path; attempt score stays distinct
  - Seeded practice bank: 3 approved practice cards per catalog language
  - Open practice attempts resume; concurrent starts are serialized per learner/language
- Phase 7 weakness detection and learner intelligence:
  - Append-only evidence stores score, difficulty, modality, hints, assistance, and error patterns
  - Deterministic detector v1 creates hypotheses only after multiple observations
  - Isolated mistakes do not confirm a weakness; conflicting evidence lowers confidence
  - Resolution requires independent success across contexts; resolved weaknesses are reassessed later
  - Optional LLM interpretation cannot mutate hypothesis status or skill state
  - Skills UI explains why a weakness exists and which attempts support it
- Phase 8 adaptive learning engine:
  - Deterministic `recommend.v1` ranking using skill states, weaknesses, goals, topics, due reviews, recent attempts, difficulty, and exposure
  - Library cards reused before generation; `needsGeneration` is set when the target skill is uncovered
  - Recommendation reason, expected benefit, and ranking factors persisted on `LearningRecommendation`
  - Learn starts the ranked card unless the learner opens a specific Explore card
  - Dashboard shows today’s recommendation, important weaknesses, improving skills, due reviews, recent activity, and goal progress estimates
- Phase 9 teaching and concept explanation:
  - Teaching is a separate module and prompt from evaluation
  - Deterministic objective, mistake-type, and strategy selection from the stored evaluation
  - Structured explanations in the preferred explanation language, with original-language, detailed, more-examples, and simple modes
  - Short concept check scored deterministically; understood / not understood is stored
  - Teaching sessions, explanation versions, and practice checks persisted; expected answers stay on the server
- Phase 10 spaced repetition and notifications:
  - Practice evaluations write `UserCardState` and versioned `ReviewSchedule` rows through `srs.v1`
  - Intervals respond to incorrect, partial, assisted, independent, and high-confidence recall
  - Suspended cards stay out of due-review lists and recommendation ranking
  - Learning reviews, user reminders, and general notifications are separate kinds
  - Preferences cover timezone, quiet hours, channels, and reminder-type opt-outs
  - In-app inbox plus log adapters for email and web push
  - BullMQ delivery with retries, unique idempotency keys, and a worker sweep
  - Learn shows the next review and can request a reminder; Settings stores reminder preferences
- Phase 11 exam preparation and learning goals:
  - Versioned `GoalFrameworkConfig` rows for catalog and custom goals
  - Distinct IELTS, TOEFL, PTE, and Cambridge structures, rubrics, and unofficial mappings
  - Concurrent goals influence recommendation, generation, evaluation notes, and feedback
  - Custom goals and custom rubrics use the same versioned architecture
  - `/goals` shows skill coverage, weaknesses, recent practice, and unofficial estimates
  - Exam figures are labeled unofficial practice estimates

Not implemented yet:

- Interviews, audio
- Production deployment
- Live email and web-push vendors
- AI usage logging on later interview and related operations

Do not treat foundation scaffolding, unused tables, or the diagnostic seed bank as a completed learning product. Schema for later phases exists; those features are not built.

## Current architecture

- Modular monolith (ADR 001)
- Next.js App Router + tRPC + Prisma + PostgreSQL/pgvector + Redis/BullMQ
- Better Auth sessions (ADR 004, ADR 011)
- Learner preferences and onboarding completion live on `LearnerProfile`, not the Better Auth `user` table (ADR 010)
- AI behind provider interfaces; OpenAI-compatible live adapter and mock fallback (ADR 003, ADR 012)
- Shared card library, private progress (ADR 007)
- Phase 4 diagnostic uses a seeded card bank and deterministic scoring (ADR 013)
- Phase 5 library search happens before generation; `/explore` is the library UI (ADR 014)
- Phase 6 practice execution and evaluation; `/learn` is the practice UI (ADR 015)
- Phase 7 deterministic weakness detection; `/skills` explains hypotheses (ADR 016)
- Phase 8 deterministic recommendation; `/dashboard` shows today’s card (ADR 017)
- Phase 9 teaching after evaluation; `/learn` offers an optional explanation (ADR 018)
- Phase 10 spaced repetition and notifications; dashboard due reviews and Settings reminders (ADR 019)
- Phase 11 versioned goal and exam frameworks; `/goals` unofficial estimates (ADR 020)

See `AGENTS.md` for folder and dependency rules.

## Important database models

Migrated:

- Identity: `User`, `Session`, `Account`, `Verification`
- Preferences: `LearnerProfile` (includes `onboardingStep` and `onboardingCompletedAt`), `Language`, `UserLanguage`, `LearningGoal`, `UserLearningGoal`, `GoalSkill`, `GoalFrameworkConfig`, `Topic`, `UserTopicPreference`
- Taxonomy: `Skill`, `LearningObjective`
- Content: `Card`, `CardSkill`, `CardTopic`, `CardGoal`, `CardObjective`
- Practice: `DiagnosticSession` (`currentIndex`, `itemLimit`, `plan`), `CardAttempt`, `Evaluation`
- Intelligence: `LearnerSkillState`, `SkillEvidence`, `SkillStateHistory`, `WeaknessHypothesis`, `WeaknessHypothesisTransition`, `WeaknessHypothesisEvidence`
- Recommendation: `LearningRecommendation`
- Teaching: `TeachingSession`, `TeachingExplanation`, `TeachingPracticeCheck`
- Memory: `UserCardState`, `ReviewSchedule`
- Ops: `Notification`, `NotificationPreference`, `ContentGenerationJob`, `PromptVersion`, `AIUsage`
- Interview/audio: `InterviewSession`, `InterviewMessage`, `InterviewEvaluation`, `AudioAsset`

Seeded reference data: languages, skill taxonomy, objectives, goals, topics, 8 diagnostic cards per catalog language, and 3 practice cards per catalog language.

See `docs/database/schema.md`.

## Current providers and integrations

- Auth: Better Auth email/password, Prisma adapter, session cookies
- LLM: OpenAI-compatible adapter at `OPENAI_BASE_URL`; mock provider for tests and missing keys
- Generation usage: prompt versions and `AIUsage` rows for card generation, quality check, embeddings, short-answer evaluation, teaching explanations, and optional weakness interpretation
- TTS/STT: interfaces only
- Storage: local disk helper
- Notifications: in-app delivery plus log adapters for email and web push; BullMQ worker and sweep
- Redis/Postgres: Docker Compose on host ports 5433 and 6380

## Completed milestones

- Repository inspected: brand-new empty project
- Architecture decisions recorded
- Roadmap and agent skills created
- Runnable local foundation boots; health checks report database, Redis, and mock AI as available
- Domain schema migrated on a fresh database; reference catalogs seeded idempotently
- Users can sign up, sign in, sign out, and complete the onboarding shell
- Live OpenAI-compatible LLM adapter is wired through the provider registry
- Learners can set languages, goals, and topics, finish a resumable diagnostic, and see initial skill estimates
- Learners can browse the approved card library and generate a small validated batch when the library has no match
- Learners can complete multiple-choice, fill-in-the-blank, and short-answer cards and receive structured evaluation feedback
- Learners can inspect evidence-backed weakness hypotheses and the attempts that support them
- Learners receive an explainable next-card recommendation and a dashboard summary of weaknesses, improving skills, due reviews, activity, and goals
- Learners can request a concept explanation after evaluation, switch explanation depth or language, and complete a short understanding check
- Learners receive versioned review schedules after practice, due-review reminders that respect preferences, and an in-app notification inbox
- Learners can keep concurrent goals, inspect unofficial exam estimates, and use custom goal rubrics through the same versioned framework architecture

## Current blockers

- Playwright's bundled Chromium download is blocked in this environment; E2E uses system Google Chrome
- Host ports 5432/6379 are already used by other local containers, so Duolin Compose uses 5433/6380

## Next recommended tasks

1. Phase 12: AI interview simulator
2. Phase 13: speaking, listening, TTS, and STT

Follow `docs/ROADMAP.md`. Do not skip to audio features before interview text mode unless a later instruction says otherwise.

List/query APIs in later phases must paginate and must use transactions for multi-step learner-state writes.

## Pending decisions

- Production hosting target (deferred until Phase 15)
- First live speech vendor (deferred until Phase 13)
- OAuth providers beyond email/password (deferred)

## Known limitations

- Listening diagnostic items show transcripts until audio exists
- Speaking diagnostic items collect written responses; pronunciation is not scored
- Diagnostic evaluation is deterministic v1, separate from the Phase 6 practice evaluation pipeline
- Users who completed the Phase 3 shell can still open the dashboard and finish profile fields later
- Stored interface language does not yet change UI copy
- Card generation is queued; `pnpm worker` must be running
- Learn currently practices multiple choice, fill in the blank, and short answer
- Learn prefers cards that have at least one skill so practice can write evidence
- Recommendation candidate lookup currently considers at most 80 approved practiceable cards per language
- Generated cards created without a skill filter can lack skill and topic links
- Teaching explanations currently run inline when the learner requests them
- Teaching concept checks are scored against accepted answers; they write assisted evidence and do not confirm weaknesses
- History is still unavailable even though attempts, evaluations, teaching sessions, review schedules, and weakness explanations are stored
- Weakness detection currently runs inline after diagnostic and practice evaluation, and again when Skills or recommendation loads so earlier evidence can form hypotheses
- Diagnostic attempts and teaching concept checks do not create review schedules
- Email and web-push notifications currently write to application logs rather than a live vendor
- `pnpm worker` must be running for delayed reminder delivery; a sweep also delivers due rows if enqueue fails
- Generation currently supports multiple choice, fill in the blank, and short answer
- Mock generation produces deterministic English placeholder cards
- Short-answer evaluation currently runs inline on submit
- Goal progress uses linked skill estimates; exam goals map that average to an unofficial practice figure, not an official band or score
- Exam time limits are stored on framework configs; practice cards are not yet full timed exam papers
- Listening and speaking exam sections still lack audio scoring

## Invariants

- No CEFR ladder as core progression
- Evidence before weakness claims
- No official exam-score claims
- No AI output directly mutating learner state
- No prompts in routers or React components
- Authorization uses the session user id only
