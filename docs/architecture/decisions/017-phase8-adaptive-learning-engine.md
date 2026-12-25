# ADR 017: Adaptive learning engine and today’s recommendation

- Status: Accepted
- Date: 2026-12-25

## Context

After Phase 7, Duolin can evaluate practice and explain weakness hypotheses, but Learn still selected the least-exposed library card. ADR 008 requires recommendation to stay a separate, deterministic operation. Spaced-repetition scheduling is still Phase 10, and teaching is still Phase 9.

## Decision

- Recommendation lives in `src/server/modules/recommendation/`. Ranking `recommend.v1` is deterministic and configurable. It does not call an LLM to choose a card.
- Inputs are skill states, unresolved weaknesses, goals, topic priorities, due review schedules, recent attempts, difficulty, and exposure. Due reviews are consumed when present; creating schedules remains Phase 10.
- Priority order is due reviews, unresolved weaknesses, exam-goal needs, other goal skills, difficulty match, and diversity. Recently practiced cards are skipped when alternatives exist.
- Library cards are reused first. `needsGeneration` is true when no approved practiceable card exists, or when no candidate covers the current target skill. Generation still searches the library first and stays a small validated batch.
- Each decision is persisted on `LearningRecommendation` with the reason, expected benefit, ranking factors, and ranking version. Manual Explore choices persist a `MANUAL` reason and do not lock later recommendations.
- Learn resumes an open practice attempt, otherwise starts the active ranked card unless the learner opened a specific card. After evaluation, matching recommendations are consumed.
- `/dashboard` shows today’s recommendation, important weaknesses, improving skills, due reviews, recent activity, and a goal-progress summary. Skill and goal numbers stay labeled as estimates.

## Consequences

- Learners can still browse `/explore` and practice a chosen card.
- Teaching explanations remain Phase 9.
- Review intervals and reminder delivery remain Phase 10, even though due-review queries already exist.
- Candidate lookup currently considers at most 80 approved practiceable cards per language.

## Alternatives considered

- LLM ranking on every card: rejected by ADR 008.
- Keeping the least-exposed fallback after weakness detection existed: rejected; the next card should be explainable.
- Blocking Learn until generation finishes: rejected; a suitable library card is practiced while a better match is generated.
