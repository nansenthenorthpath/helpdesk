# Helpdesk

## Run everything
```bash
docker compose up --build
```
Web http://localhost:8080 · API http://localhost:3100 · Mailpit http://localhost:8025

Migrations and seed run automatically (seed is skipped when data exists).

## Develop
```bash
pnpm install
cp .env.example apps/api/.env
pnpm db:up && pnpm db:migrate && pnpm db:seed
pnpm dev:api      # :3000
pnpm dev:web      # :5173, proxies /api to :3000
```

## Tests
```bash
pnpm test               # boundaries, unit and UI tests; should always be green
pnpm test:api           # API tests against a throwaway helpdesk_test database (needs pnpm db:up)
pnpm test:api step1     # one learning step
```

| Step | Build | Test file |
| --- | --- | --- |
| 1 | `infra/database`: PrismaService and module | `step1-prisma` |
| 2 | request id, validation, error filter, health | `step2-pipeline` |
| 3 | JWT login, global guard, `@Public()`, `@CurrentUser()` | `step3-auth` |
| 4 | tickets, messages, statuses, visibility | `step4-tickets` |

The API is specified in [docs/api-contract.md](docs/api-contract.md), the design in [docs/architecture.md](docs/architecture.md). Staff logins are listed in the contract.
