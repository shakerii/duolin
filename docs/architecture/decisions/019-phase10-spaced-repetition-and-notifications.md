# ADR 019: Spaced repetition and notifications

- Status: Accepted
- Date: 2026-12-26

## Context

After Phase 9, learners can practice, receive evaluation and teaching, and see due-review placeholders on the dashboard. ADR 007 keeps progress private, and the learning-engine skill requires review intervals to live outside card UI. A due review is also not automatically an email.

## Decision

- Scheduling lives in `src/server/modules/reviews/`. After a validated practice evaluation, Duolin writes `UserCardState` and `ReviewSchedule` in the same transaction as evidence and skill-state updates. Diagnostic attempts and teaching concept checks do not create schedules.
- Recall quality is derived deterministically from attempt score, hint use, and assistance: `INCORRECT`, `PARTIAL`, `ASSISTED`, `INDEPENDENT`, `HIGH_CONFIDENCE`.
- Algorithm `srs.v1` stores interval, ease, consecutive successes, algorithm version, and suspension on the schedule. `ReviewSchedule.difficulty` is the SRS ease factor, not the card difficulty. Intervals respond to recall quality and are capped at 180 days.
- Suspended cards stay out of due-review lists and recommendation ranking. Learners can resume them from Learn.
- Notifications live in `src/server/modules/notifications/`. Learning reviews, user-requested reminders, and general notifications are separate kinds. Creating a due review does not send email unless that channel is enabled.
- Delivery goes through a provider registry: in-app persistence, plus log adapters for email and web push until a live vendor is chosen. Routers do not import vendor SDKs.
- Preferences include timezone, quiet hours, channel opt-in, and reminder-type opt-out. Quiet hours delay delivery; they do not drop the reminder unless the learner opted out.
- Each notification stores a unique idempotency key `userId:kind:subjectId:scheduledFor:channel`. BullMQ delivers with retries. The worker also runs a one-minute sweep so a missed enqueue still delivers once.
- In-app notifications are listed on the dashboard and can be marked read.

## Consequences

- Dashboard due reviews become real after the first evaluated practice card.
- Recommendation continues to rank due `ReviewSchedule` rows when they exist.
- History remains unavailable as a dedicated page.
- Live email and web-push vendors remain later work; the adapters are explicit log implementations.

## Alternatives considered

- Hardcoding intervals in the Learn UI: rejected by the learning-engine skill.
- Sending every due review by email: rejected; a due review is a learning schedule, not a channel decision.
- Updating schedules from a teaching concept check: rejected; teaching practice is assisted follow-up, not independent recall of the original card.
