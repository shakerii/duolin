# ADR 016: Weakness detection and learner intelligence

- Status: Accepted
- Date: 2026-12-25

## Context

Phase 6 stores evaluations and skill evidence, but it does not turn repeated observations into explainable weakness hypotheses. ADR 005 already requires evidence before any weakness claim, and forbids an LLM from mutating learner state.

## Decision

- Weakness detection lives in `src/server/modules/weaknesses/`. Skill-state updates stay on the existing skills-module path.
- Every diagnostic and practice evaluation appends richer evidence: score, difficulty, hint use, assistance level, modality, detected errors, and topic context. Historical evidence rows are never overwritten.
- Detector `weakness-detect.v1` is deterministic. It requires multiple observations, weights recency, difficulty, evaluator confidence, modality, and assistance, and refuses to confirm a weakness from one isolated mistake.
- Detection runs in the same transaction as evidence writes. Loading Skills also re-runs the detector for existing evidence so earlier attempts can form hypotheses.
- Hypothesis statuses remain `SUSPECTED`, `CONFIRMED`, `IMPROVING`, `RESOLVED`, and `REASSESSMENT_REQUIRED`. Transitions are stored. Resolution needs repeated independent success across contexts. Resolved weaknesses become `REASSESSMENT_REQUIRED` after 21 days or after later unsuccessful evidence.
- Optional LLM interpretation uses `weakness.interpret.v1`. The validated interpretation may be stored as wording only. It cannot change status, confidence, or skill state.
- Learners inspect hypotheses on `/skills` and `/skills/weaknesses/[hypothesisId]`. Recommendation ranking stays in Phase 8.

## Consequences

- Learn still selects a least-exposed library card until the Phase 8 ranking engine exists.
- Teaching explanations remain Phase 9.
- History remains unavailable as a dedicated page, even though weakness explanations list supporting attempts.

## Alternatives considered

- One LLM prompt that lists weaknesses: rejected by ADR 005.
- Confirming a weakness from a single failed attempt: rejected; isolated mistakes are not persistent weaknesses.
- Auto-running interpretation on every detail view: rejected; interpretation is optional and must not block the deterministic explanation.
