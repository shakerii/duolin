# Teaching skill

Practical rules for concept explanations and remediation.

## When to use

Read this before adding explanation UI, teaching prompts, or post-evaluation remediation.

## Separation of duties

- Evaluation: what happened
- Teaching: how to help the learner understand and improve
- Recommendation: what to practice next

Do not combine teaching into the evaluator prompt.

## Teaching workflow

When an answer reveals a weakness:

1. Identify the learning objective
2. Inspect existing knowledge / skill state
3. Determine the mistake type
4. Select a teaching strategy
5. Generate a personalized explanation
6. Provide examples
7. Check understanding
8. Offer a short practice exercise
9. Record whether the concept was understood

## Explanation structure

Support:

- concept title
- simple explanation
- why the learner’s answer was problematic
- corrected version
- incorrect vs correct comparison
- additional examples
- common mistakes
- when the concept is used
- short practice question

Keep explanations short by default.

## Personalization inputs

Use:

- preferred explanation language
- target language
- existing knowledge
- relevant topic
- previous mistakes
- learning goal

If the learner is a software engineer, grammar examples may use realistic engineering scenarios when appropriate.

Do not assume the explanation language is the native language.

## Learner controls

The UI should support:

- simple explanation
- detailed explanation
- more examples
- practice this concept
- explain in my preferred explanation language

These actions call the teaching service. They do not re-run evaluation unless the learner submits a new answer.

## Persistence

Record:

- teaching request context
- explanation version / prompt version
- whether the learner opened it
- follow-up practice result
- understood / not understood signal

This signal may become evidence, but only through the evidence pipeline.

## Safety and quality

- Validate structured teaching output with Zod
- Isolate user answers from system instructions
- Avoid unnecessarily long lectures
- Do not shame the learner
- Do not claim official exam judgments

## Current teaching slice

- Teaching lives in `src/server/modules/teaching/` and uses `teaching.explain.v1`.
- Objective, mistake type, and strategy are selected deterministically from the stored evaluation. The LLM does not re-score the original answer.
- Default explanations use `LearnerProfile.explanationLanguageId`. Original-language requests use the native language.
- Learn offers teaching after evaluation. Learners can request simple, detailed, more examples, preferred-language, original-language, or a concept check.
- Public payloads omit practice expected answers. Practice prompts that include the expected answer are rejected.
- Understanding is stored on `TeachingSession`. Assisted `TEACHING_CHECK` evidence may update skill state through the skills module. Weakness detection ignores teaching-check evidence.

## Checklist

- [x] Teaching service is separate from evaluation
- [x] Explanation language comes from preference, not assumption
- [x] Structured schema validated
- [x] Practice check can be recorded
- [x] Prompt version stored
