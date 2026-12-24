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

## Checklist

- [ ] Teaching service is separate from evaluation
- [ ] Explanation language comes from preference, not assumption
- [ ] Structured schema validated
- [ ] Practice check can be recorded
- [ ] Prompt version stored
