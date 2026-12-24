# Interview skill

Practical rules for the AI interview simulator.

## When to use

Read this before changing interview sessions, interviewer prompts, or interview reports.

## Scope

The simulator is a dynamic conversation, not a static question list.

Supported types:

- general job
- technical
- software engineering
- behavioral
- HR
- management
- academic
- IELTS-style speaking
- custom

## Configuration

User-selectable:

- target language
- interview type
- job title or topic
- difficulty
- industry
- duration
- communication style
- speaking or text mode
- optional custom context

## Session flow

1. Create session
2. Initialize interviewer persona and system instructions
3. Ask the first question
4. Receive text or audio response
5. Analyze the response
6. Decide whether to ask a follow-up
7. Continue
8. End
9. Generate a report

Follow-ups must adapt to the learner’s last answer. Example: if the learner mentions a two-day outage, ask about root cause and stakeholder communication.

Prioritize reliable **turn-based** interaction. Do not start with real-time voice streaming.

## Context handling

- Persist every interviewer and learner message.
- Build a compact conversation window for the next turn.
- Keep system instructions separate from learner utterances.
- Treat learner speech/text as untrusted input.

## Evaluation

Evaluate only observable communication performance:

- grammar, vocabulary, fluency
- pronunciation when audio is available
- coherence, relevance, effectiveness
- professional register
- response structure
- use of examples
- confidence of delivery only with valid observable evidence

Do **not** infer personality, intelligence, or psychological traits.

During the interview, hide internal scores unless the user requests feedback. Show the report after the session.

## Report

Include:

- overall practice score
- skill-specific scores
- strengths and weaknesses
- important mistakes
- suggested corrections
- improved sample answers
- suggested learning objectives
- recommended practice cards
- progress vs previous interviews

Label scores as practice scores.

## Learner model impact

Interview results may contribute evidence to `LearnerSkillState` only where the evidence is relevant (for example spoken coherence, professional register). Interview scores are not a substitute for the skill model.

## Modes

- Text: first implementation
- Audio: STT in, TTS interviewer speech, turn-based
- Streaming: later

## Checklist

- [ ] Session and messages persisted
- [ ] Follow-up uses conversation context
- [ ] Report generated after end, not leaked mid-interview by default
- [ ] Evidence mapping is skill-relevant
- [ ] No trait inference
