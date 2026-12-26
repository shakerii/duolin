# API overview

The application API is tRPC, organized by domain.

## Planned routers

- `auth`
- `user`
- `language`
- `goal`
- `topic`
- `assessment`
- `learning`
- `card`
- `attempt`
- `evaluation`
- `skill`
- `weakness`
- `teaching`
- `interview`
- `notification`
- `analytics`
- `health` (foundation)

## Rules

- Zod-validate every external input
- Protected procedures derive the user from the session
- Ignore client-provided user IDs for authorization
- Do not expose provider keys, raw system prompts, or internal model config
- Map domain errors consistently
- Keep prompts and business rules out of routers

## Auth and user

Better Auth handles `/api/auth/*` (sign-up, sign-in, sign-out, session).

tRPC:

- `health.status` — public
- `health.protectedPing` — session required
- `user.me` — current user from the session; optional client `userId` is ignored
- `user.onboarding` — onboarding progress for the session user
- `user.completeOnboarding` — marks the session user's profile complete after languages, goals, and diagnostic
- `user.advanceWelcome` — moves a new user from the welcome step to languages
- `user.profile` — learner profile summary for the session user
- `language.list` / `language.preferences` / `language.savePreferences`
- `goal.catalog` / `goal.mine` / `goal.save` / `goal.createCustom` / `goal.dashboard` / `goal.saveCustomRubric` / `goal.update`
- `topic.catalog` / `topic.mine` / `topic.save` / `topic.createCustom`
- `skill.taxonomy` / `skill.objectives` / `skill.states`
- `assessment.status` / `assessment.startOrResume` / `assessment.submit`
- `card.types` / `card.search` / `card.get`
- `card.findOrGenerate` / `card.requestGeneration` / `card.generationJob`
- `learning.startOrResume` / `learning.hint` / `learning.submit`
- `weakness.list` / `weakness.get` / `weakness.interpret`
- `recommendation.today` / `recommendation.dashboard`
- `teaching.request` / `teaching.submitPractice`
- `review.due` / `review.get` / `review.setSuspended`
- `notification.preferences` / `notification.savePreferences` / `notification.inbox` / `notification.markRead` / `notification.requestReminder`

## Foundation

Phase 1 exposes a public health procedure. Phase 3 resolves protected procedures from the Better Auth session.
