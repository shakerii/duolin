# Duolin Roadmap

Adaptive AI language-learning platform. This is **not** a quiz app and **not** a Duolingo clone.

Core loop: assess → skill profile → weaknesses → select or generate cards → evaluate → evidence → update skills → schedule reviews.

Status legend:

- `[ ]` Not started
- `[x]` Completed

Update this file after every completed task. Never mark an unfinished feature as complete.

Cross-session sources of truth: `AGENTS.md`, `skills/*/SKILL.md`, `docs/PROJECT_CONTEXT.md`, `docs/architecture/decisions/`.

---

## Current milestone

**Completed:** Phase 11 — Exam preparation and learning goals.

**Next:** Phase 12 — AI interview simulator.

---

## Phase 1: Project foundation and architecture

**Goal:** Runnable local app, documented architecture, provider and job boundaries.

**Depends on:** none

**Acceptance criteria:**

- App boots locally from documented env vars.
- TypeScript strict mode is on.
- Docker Compose starts Postgres (pgvector) and Redis.
- tRPC health endpoint works.
- Mock AI provider interface exists.
- Worker process can start independently of Next.js.
- Knowledge files and ADRs exist.

### Documentation and knowledge

- [x] Create `docs/ROADMAP.md`
- [x] Create `AGENTS.md`
- [x] Create all `skills/*/SKILL.md` files
- [x] Create `docs/PROJECT_CONTEXT.md`
- [x] Record ADRs 001–009
- [x] Create supporting docs under `docs/product`, `docs/ai`, `docs/database`, `docs/api`
- [x] Create root `README.md`

### Application scaffold

- [x] Initialize git repository
- [x] Scaffold Next.js App Router + TypeScript strict + Tailwind
- [x] Configure ESLint and path aliases
- [x] Add shadcn/ui baseline and design tokens
- [x] Add Docker Compose for Postgres (pgvector) and Redis
- [x] Add Prisma client and initial schema
- [x] Add tRPC server, React client, and health procedure
- [x] Add application shell (landing + dashboard layout)
- [x] Mark unavailable nav items as not yet available
- [x] Add `.env.example`
- [x] Add scripts: `dev`, `worker`, `test`, `typecheck`, `db:*`
- [x] Add mock `LLMProvider` and provider registry skeleton
- [x] Add OpenAI-compatible live LLM adapter
- [x] Add BullMQ queue/worker skeleton
- [x] Wire Vitest
- [x] Wire Playwright
- [x] Verify `pnpm typecheck` and `pnpm lint`

### Security baseline

- [x] Keep secrets in env, never in client bundles
- [x] Document secret handling in README
- [ ] Add HTTP security headers later in production phase

---

## Phase 2: Database and domain modeling

**Goal:** Persist the learner intelligence domain with relational integrity.

**Depends on:** Phase 1 Prisma + Postgres

**Acceptance criteria:**

- Migrations apply cleanly on a fresh database.
- Core entities exist with FKs, indexes, and uniqueness constraints.
- Seed data covers languages, skill taxonomy, goals, and topics.
- No production reset in default scripts.

### Schema and migrations

- [x] Enable pgvector
- [x] Model User (Better Auth tables)
- [x] Model Language, UserLanguage
- [x] Model LearningGoal, UserLearningGoal
- [x] Model Topic, UserTopicPreference
- [x] Model Skill, LearningObjective (hierarchical)
- [x] Model Card and join tables (CardSkill, CardTopic, CardGoal)
- [x] Model CardAttempt, Evaluation
- [x] Model LearnerSkillState, SkillEvidence, SkillStateHistory
- [x] Model WeaknessHypothesis and transition history
- [x] Model UserCardState, ReviewSchedule
- [x] Model Notification, NotificationPreference
- [x] Model ContentGenerationJob, PromptVersion, AIUsage
- [x] Model InterviewSession, InterviewMessage, InterviewEvaluation
- [x] Model AudioAsset
- [x] Add composite uniqueness and query indexes
- [x] Add initial migration
- [x] Seed languages, taxonomy, goals, topics
- [x] Document schema in `docs/database/`

### Data integrity

- [x] Use transactions for multi-step learner-state writes
- [x] Paginate all unbounded list queries
- [x] Avoid N+1 in card and skill queries
- [x] Keep queryable properties relational; JSON only for flexible payloads

Learner-state writes from the diagnostic use `withTransaction`. User goal, topic, and skill-state lists paginate. Library search loads card metadata with relation includes and paginates.

---

## Phase 3: Authentication and user onboarding

**Goal:** Secure accounts and first-run setup.

**Depends on:** Phase 1–2

**Acceptance criteria:**

- Users can sign up, sign in, and sign out.
- Protected routes and procedures derive user ID from the session.
- Client-provided user IDs are ignored for authorization.
- New users are routed into onboarding.

### Auth

- [x] Integrate Better Auth with Prisma
- [x] Email/password sign-up and sign-in
- [x] Session cookies (httpOnly, secure in production)
- [x] Protected tRPC procedures
- [x] Middleware for authenticated app routes
- [x] Auth UI pages
- [x] Tests: unauthorized access is rejected

Next.js 16 uses `src/proxy.ts` for optimistic route protection. Layouts and tRPC still validate the session.

### Onboarding shell

- [x] Onboarding route and progress state
- [x] Persist onboarding completion on the user record
- [x] Redirect incomplete users into onboarding
- [x] E2E: sign-up reaches onboarding

Onboarding completion is stored on `LearnerProfile` (`onboardingStep`, `onboardingCompletedAt`), not on the Better Auth `user` table. Language, goal, and diagnostic steps remain Phase 4.

---

## Phase 4: Learner profile and initial assessment

**Goal:** Capture languages, goals, topics, and a first skill estimate.

**Depends on:** Phase 3

**Acceptance criteria:**

- Users can set native language, target languages, explanation language, and UI language independently.
- Users can select multiple data-driven goals and prioritize topics.
- Adaptive diagnostic covers speaking, writing, reading, listening without assessing every skill.
- Incomplete diagnostics can be resumed.
- Initial `LearnerSkillState` rows are created from diagnostic evidence.

### Profile

- [x] Language preference APIs and UI
- [x] Goal selection APIs and UI (extensible catalog)
- [x] Topic catalog, custom topics, priority
- [x] Preferred explanation language stored separately from native language

### Taxonomy and learner model

- [x] Hierarchical skill taxonomy APIs
- [x] Language-specific objectives where needed
- [x] `LearnerSkillState` create/update rules
- [x] Status derivation: UNASSESSED, LEARNING, DEVELOPING, STRONG

### Diagnostic

- [x] Diagnostic session model (explicitly identified in attempt history)
- [x] Scenario-based items across the four top-level skills
- [x] Adaptive item selection (broad sample, not exhaustive)
- [x] Resume incomplete diagnostics
- [x] Evaluate diagnostic answers into evidence
- [x] Build initial skill profile
- [x] Tests: incomplete diagnostic resume; evidence stored separately from later practice

Diagnostic items are a seeded approved bank, not Phase 5 generation. Listening uses transcripts and speaking uses written samples until audio exists (ADR 013).

---

## Phase 5: Content management and AI card generation

**Goal:** Shared card library with validated, reusable content.

**Depends on:** Phase 2 schema, Phase 1 AI skeleton

**Acceptance criteria:**

- Cards are shared unless explicitly private.
- Card types are registered with Zod schemas.
- Generated cards are validated before approval.
- Failed generation does not leave usable partial cards.
- Exact and semantic duplicate checks run before publish.

### Card system

- [x] Card type registry
- [x] Card metadata and versioning
- [x] Difficulty 0–10 as a card property
- [x] Content statuses: DRAFT, VALIDATING, APPROVED, REJECTED, ARCHIVED
- [x] Library search by language, type, skill, topic, difficulty

### Generation

- [x] Prompt templates under `src/server/ai/prompts/`
- [x] Compact generation context (no full learner history)
- [x] On-demand generation: search library first
- [x] Small-batch generation when the library lacks candidates
- [x] Runtime Zod validation of generated cards
- [x] Deterministic quality checks
- [x] Optional AI quality-check step
- [x] Content hash + exact duplicate detection
- [x] Embedding + pgvector semantic duplicate detection
- [x] Record prompt version, model, tokens, cost, latency
- [x] Tests: invalid AI output is rejected; duplicates are not published

Generation currently covers multiple choice, fill in the blank, and short answer. `/explore` searches the approved library and can request a small generation batch. Practiceable cards can be opened from Explore into `/learn`.

---

## Phase 6: Card execution and answer evaluation

**Goal:** Learners can complete cards and receive structured evaluation.

**Depends on:** Phase 4–5

**Acceptance criteria:**

- Multiple-choice, fill-in-the-blank, and short-answer cards work end to end.
- Evaluation is multi-dimensional, not pass/fail.
- Attempt score, skill estimate, and review priority remain distinct.
- Raw answers and evaluations are stored for audit/re-evaluation.

### Execution

- [x] Card renderer registry (avoid giant conditionals)
- [x] Answer input handling per card type
- [x] Focused learn UI: question, context, difficulty, skill, topic, hints, submit
- [x] Loading, empty, and error states

### Evaluation

- [x] Structured evaluation contract
- [x] Rubric selection by card type, objectives, and goals
- [x] Do not score dimensions the activity cannot assess
- [x] Deterministic evaluation for closed card types
- [x] LLM evaluation for open responses, Zod-validated
- [x] Persist evaluator model, prompt version, rubric version
- [x] Learner-facing feedback after submit
- [x] Tests: evaluation schema; closed-type scoring; mock LLM path

Practice currently covers multiple choice, fill in the blank, and short answer. Learn resumes an open attempt or starts the ranked recommendation unless a specific card was opened from Explore. After evaluation, learners can request a teaching explanation. See ADR 015, ADR 017, and ADR 018.

---

## Phase 7: Weakness detection and learner intelligence

**Goal:** Evidence-based learner intelligence, not a single LLM weakness prompt.

**Depends on:** Phase 6 evaluations

**Acceptance criteria:**

- Every evaluated attempt writes structured evidence.
- Historical evidence is never overwritten.
- Weakness hypotheses require multiple observations.
- The UI can explain why a weakness exists and which attempts support it.

### Evidence

- [x] Evidence fields: skill, type, behavior, polarity, severity, confidence, attempt, context, version
- [x] Distinguish recognition vs production
- [x] Account for hints and assistance

### Hypotheses and updates

- [x] `WeaknessHypothesis` statuses and history
- [x] Deterministic detector v1
- [x] Recency, difficulty, evaluator confidence, repeated patterns
- [x] Isolated mistakes do not create confirmed weaknesses
- [x] Conflicting evidence reduces confidence
- [x] Resolution requires consistent success across contexts
- [x] Periodic reassessment of resolved weaknesses
- [x] Optional LLM interpretation that cannot mutate state directly
- [x] Explainability queries for weaknesses and decisions
- [x] Tests: detector fixtures; no overwrite of evidence

Evidence now stores score, difficulty, hint use, assistance, modality, and error patterns. Detector `weakness-detect.v1` updates hypotheses after diagnostic and practice evaluations. Learners inspect explanations on `/skills`. See ADR 016.

---

## Phase 8: Adaptive learning engine

**Goal:** Recommend the next card with an explainable reason.

**Depends on:** Phase 5–7

**Acceptance criteria:**

- `LearningRecommendationService` returns a card, reason, objective, and whether generation is needed.
- Ranking is deterministic and configurable.
- Learners can still explore manually.
- Dashboard shows today’s recommendation without becoming an analytics dump.

### Recommendation

- [x] Inputs: skill states, weaknesses, goals, topics, due reviews, recent attempts, difficulty, exposure
- [x] Priority rules: unresolved weaknesses, exam needs, overdue reviews, diversity
- [x] Difficulty matching to current skill estimate
- [x] Content diversity and recency filters
- [x] Reuse library cards before generating
- [x] Persist recommendation reason
- [x] Manual explore path remains available
- [x] Tests: ranking fixtures; no LLM required to choose a card

### Dashboard

- [x] Today’s recommendation
- [x] Important weaknesses
- [x] Improving skills
- [x] Due reviews
- [x] Recent activity
- [x] Goal progress summary

Recommendation `recommend.v1` ranks approved practiceable cards and persists the reason on `LearningRecommendation`. Learn uses the ranked card unless the learner opens a specific Explore card. Due-review inputs are read when schedules exist. Interval calculation is Phase 10. See ADR 017 and ADR 019.

---

## Phase 9: Teaching and concept explanation

**Goal:** Teach the underlying concept after evaluation.

**Depends on:** Phase 6 evaluation (teaching is a separate operation)

**Acceptance criteria:**

- Evaluation and teaching are separate services and prompts.
- Explanations use the preferred explanation language.
- Learners can request a simpler or more detailed explanation.

### Teaching service

- [x] Identify objective and mistake type from evaluation
- [x] Select teaching strategy
- [x] Generate structured explanation (title, simple explanation, comparison, examples, practice)
- [x] Personalize with topic, goal, and prior mistakes
- [x] Keep explanations concise
- [x] Check understanding with a short practice item
- [x] Record whether the concept was understood
- [x] Support: simple, detailed, more examples, practice, original-language explanation
- [x] Tests: teaching prompt isolation; explanation schema validation

Teaching `teaching.explain.v1` is a separate prompt from evaluation. Learn offers an optional explanation after submit, using the preferred explanation language by default. See ADR 018.

---

## Phase 10: Spaced repetition and notifications

**Goal:** Review scheduling and reminders with idempotent delivery.

**Depends on:** Phase 6 attempts, Phase 1 jobs

**Acceptance criteria:**

- User-card schedules are stored outside card UI components.
- Intervals respond to recall quality.
- Reminders respect timezone, quiet hours, and opt-outs.
- Duplicate notifications are not created.

### Scheduling

- [x] UserCardState + ReviewSchedule
- [x] Outcomes: incorrect, partial, assisted, independent, high confidence
- [x] Algorithm version stored on the schedule
- [x] Suspension status
- [x] Distinguish learning reviews, user reminders, and general notifications
- [x] Tests: interval calculations

After a practice evaluation, `srs.v1` writes `UserCardState` and `ReviewSchedule`. Intervals follow recall quality. Suspended cards stay out of due-review lists. See ADR 019.

### Notifications

- [x] Provider-independent notification service
- [x] In-app, email, web push adapters
- [x] Preferences, timezone, quiet hours
- [x] BullMQ delivery with retries
- [x] Idempotency keys and delivery status
- [x] Tests: no duplicate delivery for the same reminder

In-app delivery is persisted. Email and web push currently use log adapters. Quiet hours delay delivery. Idempotency keys prevent duplicate reminders. See ADR 019.

---

## Phase 11: Exam preparation and learning goals

**Goal:** Data-driven goals, including versioned exam configs.

**Depends on:** Phase 4 goals, Phase 8 recommendation

**Acceptance criteria:**

- Multiple concurrent goals can influence selection, evaluation, and feedback.
- IELTS, TOEFL, and PTE do not share a single scoring assumption.
- AI scores are labeled unofficial practice scores.

### Goal framework

- [x] Versioned exam structures and rubrics
- [x] Goal-specific skills, objectives, activity types, time constraints
- [x] Custom goals and custom rubrics through the same architecture
- [x] Combine goals (example: IELTS speaking + software engineering scenario)
- [x] Goals dashboard with unofficial estimates
- [x] Do not claim official exam scores

Versioned `GoalFrameworkConfig` rows keep IELTS, TOEFL, PTE, and Cambridge scoring distinct. `/goals` shows unofficial practice estimates. Combined goals influence `recommend.v2`, generation context, and evaluation notes. See ADR 020.

---

## Phase 12: AI interview simulator

**Goal:** Dynamic interviewer sessions with a post-session report.

**Depends on:** Phase 6 evaluation, Phase 7 evidence; audio optional until Phase 13

**Acceptance criteria:**

- Turn-based interviews adapt follow-ups to the learner’s answers.
- Full conversation and evaluation history are stored.
- Reports include strengths, mistakes, corrections, and recommended practice.
- Interview evidence updates skill state only where relevant.
- Personality/intelligence traits are never inferred.

### Sessions

- [ ] Interview configuration
- [ ] Session lifecycle: create, question, respond, follow-up, end, report
- [ ] Text mode first
- [ ] Conversation UI without live internal scores
- [ ] Detailed report after completion
- [ ] Compare with previous interviews
- [ ] Tests: session persistence; follow-up uses conversation context

---

## Phase 13: Speaking, listening, TTS, and STT

**Goal:** Reliable turn-based audio, not real-time streaming first.

**Depends on:** Phase 1 storage/providers, Phase 6 cards

**Acceptance criteria:**

- TTS assets are cached by content + voice config.
- STT stores original audio references and transcript metadata.
- Pronunciation is not inferred from transcript text alone.
- Audio access is authorized; deletion policies exist.

### Audio

- [ ] TTS provider + cache keys
- [ ] STT provider
- [ ] Object/local storage for audio files
- [ ] Listening cards with playback
- [ ] Speaking cards with recording/upload
- [ ] Pronunciation evaluation via audio-capable analysis
- [ ] Distinguish transcript confidence from pronunciation confidence
- [ ] Upload validation and access control
- [ ] Tests: mocked TTS/STT providers

---

## Phase 14: Analytics and progress dashboard

**Goal:** Learner-visible progress without presenting estimates as objective truth.

**Depends on:** Phase 7–10

**Acceptance criteria:**

- Skills dashboard shows ability, confidence, trend, evidence, mistakes, and recommended practice.
- History is paginated.
- Estimates are labeled as estimates.

### Analytics

- [ ] Skills dashboard
- [ ] Attempt history and evaluation detail
- [ ] Weakness explainability views
- [ ] Goal progress views
- [ ] Activity consistency / streak as secondary signal
- [ ] Avoid unbounded analytics queries

---

## Phase 15: Optimization, testing, and production readiness

**Goal:** CI-quality tests, observability, and documented deployment.

**Depends on:** earlier phases as they land; start tests alongside features

**Acceptance criteria:**

- Critical journeys have E2E coverage.
- AI calls are mocked in normal CI.
- Deployment docs exist.
- Rate limiting and prompt-injection defenses are in place.

### Testing

- [ ] Unit tests for skill updates, weakness rules, ranking, SRS, cache keys, schemas
- [ ] Integration tests with mocked providers
- [ ] AI evaluation fixtures and regression sets
- [ ] E2E: onboarding → diagnostic → learn → review → interview
- [ ] Do not require live model calls in CI

### Optimization and reliability

- [ ] Redis cache categories with explicit invalidation
- [ ] Cache stampede protection and job idempotency
- [ ] AI observability: provider, model, prompt version, tokens, cost, latency, retries
- [ ] Rate limiting
- [ ] Prompt-injection defenses and structured context boundaries
- [ ] User data deletion and retention
- [ ] Logging without unnecessary sensitive content

### Deployment

- [ ] Production README and env matrix
- [ ] Migration deploy instructions
- [ ] Worker process deployment
- [ ] Health checks
- [ ] Backup and restore notes
- [ ] Never auto-reset production data

---

## MVP mapping

| MVP | Roadmap phases |
| --- | --- |
| MVP 1 Foundation | Phase 1 |
| MVP 2 Learner intelligence | Phases 2–4, 7 (initial) |
| MVP 3 Learning experience | Phases 5–6, 9 |
| MVP 4 Adaptive engine | Phases 7–8, 10, dashboard |
| MVP 5 Advanced | Phases 11–15 |

Implement incrementally. Every phase must leave the application in a working state.

---

## Implementation rules

1. Work incrementally; do not generate the entire application at once.
2. Prefer a working vertical slice.
3. Keep business logic out of React components and prompts out of tRPC routers.
4. Validate every AI structured output.
5. Never let AI output mutate learner state without explicit business rules.
6. Update this roadmap, relevant skills, and `docs/PROJECT_CONTEXT.md` after significant work.
7. Record architectural decisions in `docs/architecture/decisions/`.
