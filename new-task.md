Continue implementing Duolin.

This is a new chat. Do not assume previous conversation context.

First recover project state from:
- AGENTS.md
- docs/PROJECT_CONTEXT.md
- docs/ROADMAP.md
- relevant skills/*/SKILL.md
- docs/architecture/decisions/

Then implement the next unfinished roadmap work incrementally.

Current next task: Phase 12 — AI interview simulator.
Do not skip to audio until its dependencies exist.

Work incrementally. Keep the app in a working state.
Update ROADMAP.md, PROJECT_CONTEXT.md, and any relevant skill/ADR files when you finish a milestone.
Do not mark unfinished work complete.
Do not commit unless I ask.

## Last completed milestone

Phase 11 — Exam preparation and learning goals (2026-12-26).

Implemented:
- Versioned `GoalFrameworkConfig` rows for catalog and custom goals
- Distinct IELTS, TOEFL, PTE, and Cambridge structures, rubrics, and unofficial score mappings
- Concurrent goals influencing recommendation, generation, evaluation, and feedback
- Custom goals and custom rubrics through the same versioned architecture
- `/goals` dashboard with skill coverage, weaknesses, recent practice, and unofficial estimates
- Exam figures labeled as unofficial practice estimates, never official scores

See ADR 020. Next unfinished work is Phase 12.
