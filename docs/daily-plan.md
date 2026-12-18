# Working day plan: Helpdesk (NestJS practice)

Friday, 18 December 2026 · 10:00–19:00 · lunch 1 h · 8 h of work

These are planning blocks, not a record of when each item was finished. "Me" = written by hand with guidance. "AI" = written by the AI assistant.

| Time | Work | By | Status |
| --- | --- | --- | --- |
| 10:00–11:00 | Task analysis: roles, ticket lifecycle, SLA, required NestJS mechanisms | Me | Done |
| 11:00–12:00 | Git repository, pnpm monorepo, module folders, architecture | AI | Done |
| 12:00–13:00 | NestJS project from scratch: modules, controllers, services, DI | Me | Done |
| 13:00–14:00 | **Lunch** | | |
| 14:00–14:30 | Environment validation and typed config | Me | Done |
| 14:30–15:30 | Database schema, seed, Docker, React UI, API contract and tests | AI | Done |
| 15:30–16:00 | `PrismaService` and database module | Me | Done |
| 16:00–16:45 | Request id middleware and exception filter | Me, filter fixed by AI | Done |
| 16:45–17:15 | Health module, DTO and validation, tickets module skeleton | Me | Done |
| 17:15–18:00 | JWT auth, guards, ticket endpoints | AI | Done |
| 18:00–18:15 | Demo accounts, one-click login, browser check | AI | Done |
| 18:15–19:00 | Roles: `@Roles()`, `RolesGuard`, ticket assignment | Me | In progress |

## What works now
- Public ticket form, staff login, ticket list with filters, ticket page, reply, status and priority changes.
- Request id, validation, one error format, health endpoints, JWT guard, per-ticket access guard (404).
- `docker compose up` starts the database, migrations, seed, API and web.

## What I practised
Modules, controllers, providers and dependency injection, configuration, middleware, pipes and DTOs, exception filters. Guards and custom decorators: reviewed, still to write myself.

## Not done yet
- Roles and assignment, Swagger, logging interceptor, response serialization by role.
- SLA timers, queues, events, scheduler, inbound and outbound mail.
- WebSocket, routing rules, auto-assignment, macros, merge, CSAT, reports.
- Rate limiting, attachments, API v2, customer login by email link, settings screens.
- Health check does not test the database yet.

## Next working day
1. Explain the auth and tickets code line by line.
2. Swagger and logging interceptor.
3. Events and audit log, then queues and mail.
4. SLA with a controllable clock.
