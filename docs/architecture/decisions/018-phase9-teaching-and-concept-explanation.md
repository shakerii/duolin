# ADR 018: Teaching and concept explanation

- Status: Accepted
- Date: 2026-12-25

## Context

Phase 6 evaluates practice answers, and ADR 008 requires teaching to stay a separate operation. After evaluation, learners still saw only score feedback and the stored card explanation. Teaching must not re-score the original answer or choose the next card.

## Decision

- Teaching lives in `src/server/modules/teaching/`. Evaluation and recommendation stay in their own modules and prompts.
- After a practice evaluation, Learn offers an optional explanation. The learner can request a simple explanation, more detail, more examples, the preferred explanation language, the original/native language, or a short concept check.
- Objective, mistake type, and teaching strategy are identified deterministically from the stored evaluation. The LLM generates the explanation only.
- Explanations use `teaching.explain.v1`, are coerced for common JSON drift, Zod-validated, and rejected if the practice prompt includes the expected answer.
- Default explanations use `LearnerProfile.explanationLanguageId`. Original-language requests use the native language and do not assume those two languages are the same.
- Persist `TeachingSession`, versioned `TeachingExplanation` rows, and `TeachingPracticeCheck`. Public payloads omit expected answers.
- The concept check is scored deterministically. Understanding is stored on the session. A successful or unsuccessful check may write assisted `TEACHING_CHECK` evidence through the skills-module path. Weakness detection continues to use diagnostic and practice evidence only.
- Teaching runs inline when the learner requests it, and records AI usage. It does not change the stored evaluation score.

## Consequences

- Learn shows evaluation first, then an optional teaching panel, then the next recommended card.
- Review scheduling and reminder requests remain Phase 10.
- History remains unavailable as a dedicated page, even though teaching sessions are stored.

## Alternatives considered

- Combining teaching into the evaluator prompt: rejected by ADR 008.
- Auto-generating an explanation on every submit: rejected; teaching is optional and costs a model call.
- Updating weakness hypotheses from a single teaching check: rejected; teaching practice is assisted follow-up, not independent practice evidence.
