# Exam preparation skill

Practical rules for goals, exam configs, and unofficial practice scoring.

## When to use

Read this before adding a learning goal, exam rubric, or exam-style activity.

## Goal framework

Goals are data-driven. Do not hardcode goal behavior in UI conditionals.

A user may select multiple goals. Each goal can have:

- name, description, category
- target language
- optional target date
- priority
- assessment framework
- associated skills, topics, objectives

Initial catalog:

- IELTS Academic
- IELTS General Training
- TOEFL iBT
- PTE Academic
- Cambridge English
- General English
- Business English
- Professional communication
- Academic English
- Software engineering communication
- Job interview preparation
- University preparation
- Travel
- Daily conversation
- Custom user-defined goals

Custom goals use the same architecture as catalog goals.

## Versioned exam configurations

IELTS, TOEFL, and PTE do **not** share a scoring system or task structure.

Each exam config stores:

- version
- source notes
- sections / task formats
- timing constraints
- skills and objectives
- rubrics
- unofficial score mapping
- preparation priorities

When official formats change, add a new config version. Do not mutate the old version that historical attempts reference.

## Influence, not exclusion

A goal influences card selection, evaluation, and feedback. It does not exclude other useful practice.

Example combination:

IELTS Academic + Business English + software engineering →

“Explain the technical and business consequences of a production incident using language appropriate for an IELTS speaking task.”

## Scoring honesty

- AI scores are unofficial practice estimates.
- Label them as such in UI and stored reports.
- Never claim an official exam score, band, or certificate outcome.
- Do not present unvalidated skill estimates as exam results.

## Implementation rules

- Store exam structures as data + versioned config, not scattered constants.
- Evaluation loads the rubric version for the active goal when the activity is exam-shaped.
- Goals dashboard shows skill coverage, practice history, unofficial estimates, weaknesses, and recommendations per goal.
- Custom rubrics must still go through the evaluation contract and versioning rules.

## Checklist

- [ ] Goal catalog is data, not UI switches
- [ ] Exam config is versioned
- [ ] Rubric version stored on evaluations
- [ ] UI labels scores as unofficial
- [ ] Multiple goals can apply to one recommendation
