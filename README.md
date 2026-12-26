# Duolin

Adaptive AI language-learning platform. Duolin estimates multidimensional skills, detects weaknesses from evidence, and selects or generates practice to improve actual language ability.

This is not a Duolingo clone and not a linear CEFR course.

## Status

Local foundation, authentication, learner profile setup, the initial diagnostic, the shared card library, card practice with structured evaluation, evidence-backed weakness detection, explainable recommendations, post-evaluation teaching explanations, spaced-repetition schedules, and reminder delivery are in place. Exams, interviews, and audio come later. See [docs/PROJECT_CONTEXT.md](docs/PROJECT_CONTEXT.md) and [docs/ROADMAP.md](docs/ROADMAP.md).

## Stack

- Next.js App Router, React, TypeScript
- tRPC, Prisma, PostgreSQL + pgvector
- Redis, BullMQ
- Tailwind CSS, shadcn/ui
- pnpm

## Local setup

Requirements:

- Node.js 22+
- pnpm
- Docker

```bash
cp .env.example .env
docker compose up -d
pnpm install
pnpm db:migrate
pnpm db:seed
pnpm dev
```

Docker Compose publishes Postgres on host port `5433` and Redis on `6380` to avoid colliding with other local services.

Worker (separate terminal):

```bash
pnpm worker
```

App: [http://localhost:3000](http://localhost:3000)

## Scripts

| Script | Purpose |
| --- | --- |
| `pnpm dev` | Next.js development server |
| `pnpm worker` | BullMQ worker process |
| `pnpm build` | Production build |
| `pnpm lint` | ESLint |
| `pnpm typecheck` | TypeScript |
| `pnpm test` | Vitest |
| `pnpm test:e2e` | Playwright (uses system Google Chrome if Playwright browsers cannot be downloaded) |
| `pnpm db:migrate` | Apply Prisma migrations |
| `pnpm db:seed` | Seed reference data |

## Documentation

- [AGENTS.md](AGENTS.md) — agent instructions
- [docs/ROADMAP.md](docs/ROADMAP.md) — phased plan
- [docs/PROJECT_CONTEXT.md](docs/PROJECT_CONTEXT.md) — current snapshot
- [docs/architecture/decisions](docs/architecture/decisions) — ADRs
- [skills](skills) — implementation skills

## Environment

Copy `.env.example` to `.env`. Never commit secrets. Set `BETTER_AUTH_SECRET` to a random value of at least 32 characters (`openssl rand -base64 32`). AI keys stay server-side. Set `AI_PROVIDER=openai` and `OPENAI_API_KEY` to use the OpenAI-compatible adapter at `OPENAI_BASE_URL` (default `https://api.openai.com/v1`). If no LLM key is set, the mock provider is used.

After signing up, new users set languages, goals, and topics, then complete a short diagnostic before the dashboard is available. Run `pnpm db:seed` so the diagnostic and practice card banks exist. Keep `pnpm worker` running if you generate cards from Explore, when a recommendation needs new content, or when delayed review reminders should be delivered. Open `/dashboard` for today’s recommendation, `/learn` to complete a practice card, `/goals` for unofficial goal estimates, or `/settings` to set reminder timezone and quiet hours.
