# Helpdesk architecture

## Style
Modular monolith: one NestJS deployable (HTTP, WebSocket, queue workers, scheduler), one PostgreSQL, Redis for queues, a React SPA. A single team and ~20k tickets give no reason to split services; strict module boundaries keep extraction possible.

## Context
```
browser ──► web (nginx, React) ──/api──► api (NestJS) ──► PostgreSQL
mail provider ──signed webhook──────────►     │      ──► Redis (BullMQ)
                                              └──────► Mailpit (SMTP)
```

## Backend layout (`apps/api/src`)
```
app/setup.ts            versioning, CORS, Swagger (shared by main.ts and tests)
config/                 env validation and typed sections
common/                 decorators, guards, pipes, interceptors, filters, middleware, errors
infra/                  database, queue, cache, clock, request-context
modules/<name>/
  <name>.module.ts  <name>.controller.ts  <name>.service.ts  <name>.repository.ts
  dto/  index.ts
```
Flat modules with suffixed files; add a subfolder only past about 12 files.

## Dependency rules (checked by `pnpm test` → `scripts/check-boundaries.mjs`)
- `modules` may use `infra`, `common`, `config`; never the reverse.
- A module is imported only through its `index.ts` or `*.module.ts`. No cycles.
- `sla`, `notifications`, `audit`, `mail`, `realtime` subscribe to ticket events; `tickets` never calls them.

```mermaid
graph TD
  auth --> users
  tickets --> groups & routing & messages
  routing --> groups
  sla & notifications & audit & mail & realtime -. events .-> tickets
  reports --> tickets
```

## Frontend layout (`apps/web/src`)
`app/` wiring, `features/{auth,tickets,ticket-detail,customer-portal}` with a public `index.ts`, `shared/{api-client,ui}`.

## Data
Schema: `apps/api/prisma/schema.prisma`. The database itself enforces case-insensitive unique emails, sequential ticket numbers (gaps possible after rollbacks), one default group, one CSAT rating per ticket, unique inbound and outbound mail keys, value ranges and the ticket status transitions.

## Not built yet
SLA timers, queues, inbound and outbound mail, auto-assignment, WebSocket, macros, merge, CSAT flow, reports, settings screens.
