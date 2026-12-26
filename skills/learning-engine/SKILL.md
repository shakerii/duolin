# Learning engine skill

Practical rules for learner profiles, skill estimates, weaknesses, recommendations, and spaced repetition.

## When to use

Read this before changing skill state, diagnostic flow, weakness detection, card recommendation, or review scheduling.

## Learner profiles

A learner profile is multidimensional.

Store independently:

- native/original language
- target language(s)
- preferred dialect/locale
- interface language
- preferred explanation language

Do not assume native language equals explanation language.

Goals and topics are data-driven. A user may have multiple goals and prioritized topics, including custom topics.

## Skill taxonomy

Top-level skills: Speaking, Writing, Reading, Listening.

Children include grammar, vocabulary, and skill-specific objectives. Skills form a parent/child hierarchy.

Rules:

- Do not treat every skill as applicable to every language.
- Share taxonomy structure; attach language-specific objectives and criteria where needed.
- Do not drive progression with A1–C2 ladders.

## Skill estimation

`LearnerSkillState` is per `(userId, languageId, skillId)`:

- `estimatedAbility` 0–100
- `confidence` 0–1
- `evidenceCount`
- `lastAssessedAt`, `lastPracticedAt`
- `trend`, `status`, `priority`

Statuses: `UNASSESSED`, `LEARNING`, `DEVELOPING`, `STRONG`.

Derive status from explicit configurable thresholds. Do not present ability as calibrated proficiency until validated against external assessments.

Keep these distinct:

1. Attempt score — performance on this activity
2. Skill estimate — accumulated evidence
3. Review priority — urgency to practice again

## Weakness detection

Separate:

1. Observed evidence
2. Detected patterns
3. Weakness hypotheses
4. Skill estimates
5. Learning decisions

Do not implement weakness detection as one LLM prompt that returns a list.

Deterministic v1 algorithm must:

- require multiple attempts
- weight recent relevant evidence more
- consider difficulty and evaluator confidence
- distinguish recognition from production
- discount hinted/assisted success
- detect repeated error patterns
- refuse to confirm a weakness from one isolated mistake
- track positive and negative evidence
- lower confidence when observations conflict

An LLM may propose hypotheses. Final state updates follow explicit rules.

Hypothesis statuses: `SUSPECTED`, `CONFIRMED`, `IMPROVING`, `RESOLVED`, `REASSESSMENT_REQUIRED`.

Do not resolve a weakness after one success. Require repeated success across contexts. Reassess resolved weaknesses later. Keep transition history.

Explainability is a product requirement. The system must be able to answer:

- Why do we believe this weakness exists?
- Which attempts support it?
- How confident are we?
- What improved?
- Why was this card selected?

## Adaptive learning and content selection

`LearningRecommendationService` is deterministic in v1. Do not call an LLM to pick every card.

Inputs: skill states, weaknesses, goals, topics, due reviews, recent attempts, available cards, difficulty, time, exposure, progress.

Outputs: card, reason, target objective, expected benefit, priority, `needsGeneration`.

Priorities:

- unresolved important weaknesses
- exam-specific requirements
- overdue reviews
- weak skills tied to goals
- difficulty near current ability
- diversity
- recent repetition limits
- user preferences

Learners may explore manually. Recommendations never permanently lock a skill or topic.

Selection flow:

1. Search library
2. Filter unsuitable cards
3. Rank
4. Reuse if suitable
5. Generate only if needed

## Spaced repetition

Scheduling is its own subsystem. Do not hardcode intervals in card UI.

Track per user-card:

- last reviewed, next review, review count
- consecutive successful recalls
- difficulty, recall quality, hint usage
- algorithm version, suspension

Outcomes: incorrect, partially correct, correct with assistance, correct independently, correct with high confidence.

Intervals respond to recall quality. Distinguish redundant content from intentional retrieval practice.

## Diagnostic

Do not generate thousands of cards for a new user.

The diagnostic:

- samples speaking, writing, reading, listening
- uses multiple topics
- prefers scenarios over isolated grammar items
- does not assess every skill
- can be resumed if incomplete
- is identified explicitly in attempt history

Start with a broad estimate. Refine through normal practice.

Phase 6 practice notes:

- Learn resumes an open `PRACTICE` attempt or starts the active `recommend.v2` card unless the learner opened a specific Explore card. Cards generated without a skill filter may lack skill links; Explore can still open them by id.
- After a validated evaluation, write `PRACTICE_ATTEMPT` evidence and update skill state through the existing skills path. Then run detector `weakness-detect.v1` and `srs.v1` review scheduling.
- Keep attempt score, skill estimate, and review priority distinct on the Learn UI.

Phase 7 weakness notes:

- Evidence is append-only and stores score, difficulty, modality, hints, assistance, and error patterns.
- Isolated mistakes do not confirm a weakness. Confirmation needs multiple unsuccessful observations.
- Hinted success is discounted and does not count as independent evidence for resolution.
- Optional LLM interpretation may add wording. It cannot change hypothesis status, confidence, or skill state.
- Explain hypotheses on `/skills` and `/skills/weaknesses/[hypothesisId]`.

Phase 8 recommendation notes:

- `LearningRecommendationService` lives in `src/server/modules/recommendation/`. Ranking `recommend.v2` is deterministic and does not call an LLM. Combined active goals add a ranking bonus when one card serves more than one goal.
- Persist the reason, expected benefit, ranking factors, and version on `LearningRecommendation`.
- Reuse approved library cards first. Set `needsGeneration` when no candidate covers the target skill.
- Manual Explore choices persist a `MANUAL` reason. Recommendations never lock a skill or topic.
- Due `ReviewSchedule` rows influence ranking when they exist.
- Dashboard shows today’s recommendation without becoming an analytics dump.

Phase 9 teaching notes:

- Teaching is a separate operation after evaluation. It does not re-score the original answer or choose the next card.
- Default explanations use the preferred explanation language. Original-language requests use the native language.
- A teaching concept check may write assisted `TEACHING_CHECK` evidence through the skills path. Weakness detection continues to use diagnostic and practice evidence only.

Phase 10 review notes:

- Scheduling lives in `src/server/modules/reviews/`. Intervals are not hardcoded in card UI.
- After practice evaluation, write `UserCardState` and `ReviewSchedule` with algorithm version `srs.v1`.
- Map recall quality from score, hints, and assistance. Teaching checks and diagnostic attempts do not create schedules.
- Suspended cards stay out of due-review lists and recommendation ranking.

Phase 11 goal notes:

- Versioned frameworks live on `GoalFrameworkConfig`. Evaluation loads the matching exam rubric when card skills overlap an active exam goal.
- Unofficial exam estimates are derived from linked skill estimates and labeled as unofficial.
- Custom goals store versioned rubrics through the same framework table.

Phase 4 diagnostic notes:

- Sessions persist `plan`, `currentIndex`, and `itemLimit` so incomplete diagnostics can resume.
- Attempts use `CardAttempt.kind = DIAGNOSTIC` and a `diagnosticSessionId`.
- Diagnostic evidence uses `evidenceType = DIAGNOSTIC_ATTEMPT` and updates skill state through `recordEvidenceAndUpdateSkillState`.
- Until audio exists, listening items show transcripts and speaking items collect written samples. Do not score pronunciation from those responses.

## Checklist

- [ ] Evidence written before skill-state update
- [ ] State update is deterministic
- [ ] Recommendation reason persisted
- [ ] CEFR not used as the progression engine
- [ ] Manual explore still possible
