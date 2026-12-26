Continue implementing Duolin.

This is a new chat. Do not assume previous conversation context.

First recover project state from:
- AGENTS.md
- docs/PROJECT_CONTEXT.md
- docs/ROADMAP.md
- relevant skills/*/SKILL.md
- docs/architecture/decisions/

Then implement the next unfinished roadmap work incrementally.

Current next task: Phase 11 — Exam preparation and learning goals.
Do not skip to interviews or audio until their dependencies exist.

Work incrementally. Keep the app in a working state.
Update ROADMAP.md, PROJECT_CONTEXT.md, and any relevant skill/ADR files when you finish a milestone.
Do not mark unfinished work complete.
Do not commit unless I ask.

## Last completed milestone

Phase 10 — Spaced repetition and notifications (2026-12-26).

Implemented:
- Deterministic `srs.v1` scheduling after practice evaluation
- `UserCardState` and `ReviewSchedule` with recall quality, algorithm version, and suspension
- Provider-independent notifications with in-app inbox and log adapters for email/web push
- Timezone, quiet hours, channel, and reminder-type preferences
- BullMQ delivery, unique idempotency keys, and a worker sweep
- Learn next-review panel, dashboard due reviews, and Settings reminder preferences

See ADR 019. Next unfinished work is Phase 11.
