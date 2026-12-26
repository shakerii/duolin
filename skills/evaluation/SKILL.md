# Evaluation skill

Practical rules for scoring answers and producing skill evidence.

## When to use

Read this before changing rubrics, evaluators, attempt persistence, or evidence extraction.

## Purpose

Evaluation determines **what happened** on an attempt.

It does not teach the concept and does not choose the next card. Those are teaching and recommendation.

## Scoring principles

Do not reduce an answer to pass/fail.

Score relevant dimensions only. Example speaking weights are illustrative, not constants.

Rubric depends on:

- card type
- learning objectives
- learning goals / exam config

Do not score dimensions the activity cannot assess:

- multiple choice → recognition, not pronunciation
- writing → written production
- speaking audio → spoken production; pronunciation only with audio analysis
- transcript alone → not pronunciation quality

## Evaluation contract

Every evaluation persists:

- overall score
- dimension scores
- confidence per dimension
- supporting evidence
- detected errors
- suggested corrections
- positive observations
- learner-facing feedback
- suggested next objective
- evaluator model
- prompt version
- rubric version

Store the raw answer and the evaluation so the attempt can be audited or re-evaluated.

## Closed vs open items

- Closed types (multiple choice, some fill-in): deterministic evaluation first.
- Open types (short answer, writing, speaking): LLM evaluation allowed, always Zod-validated.
- Hybrid: deterministic checks plus LLM judgment.

Never write skill state from the raw model response. Map evaluation → evidence → deterministic state update.

## Skill evidence

Each evaluated attempt should emit structured evidence:

- skill or objective id
- evidence type
- observed behavior
- polarity (positive/negative)
- severity
- evaluator confidence
- source attempt
- context
- timestamp
- evaluation version

Do not overwrite historical evidence. Re-evaluation creates a new evaluation version and new evidence, or an explicit supersession record. It does not silently edit the old row.

## Confidence

Record evaluator confidence separately from learner skill confidence.

Low-confidence evaluations should influence skill estimates less.

Hint usage and assistance reduce the weight of positive evidence.

## Versioning

Version:

- evaluation logic
- prompts
- rubrics
- card content

Historical attempts keep the versions that produced them. Changing a prompt must not rewrite old scores in place.

## Current practice evaluation

- Closed types (multiple choice, fill in the blank) use deterministic scoring in `src/server/modules/evaluation/closed.ts`.
- Short answers use `evaluation.short-answer.v1`, then `coerceEvaluationOutput`, then Zod validation.
- Rubrics are selected from card type, objectives, goal categories, and the active versioned goal framework. Unassessable dimensions are omitted.
- IELTS, TOEFL, PTE, and Cambridge short-answer rubrics stay distinct. Exam-related results stay labeled unofficial.
- Live models sometimes return 0–100 scores or string evidence. Coerce that drift before validation, including clipping oversized evidence and feedback to the contract limits. Reject output that still fails the contract.
- Practice evidence uses `evidenceType = PRACTICE_ATTEMPT` and updates skill state through `recordEvidenceAndUpdateSkillState`.
- Evidence rows also store score, difficulty, assistance level, detected errors, and topic context so the weakness detector can explain later hypotheses.
- Attempt score stays on `CardAttempt.attemptScore`. It is shown separately from the skill estimate.
- Teaching and recommendation stay out of the evaluator prompt. Suggested next objective may be stored as evaluation metadata.

## Exam labeling

If a goal uses IELTS/TOEFL/PTE rubrics, label results as unofficial practice scores. Never present them as official exam scores.

## Checklist

- [ ] Rubric matches card type and objectives
- [ ] Unassessable dimensions omitted
- [ ] Output validated
- [ ] Evidence rows appended
- [ ] Versions stored
- [ ] Teaching not folded into the evaluator prompt
