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

## Foundation

Phase 1 exposes a public health procedure and a protected placeholder that fails closed until auth exists.
