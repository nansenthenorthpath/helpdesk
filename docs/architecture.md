# Helpdesk — Architecture

## Style
Modular monolith (NestJS) + the same codebase running BullMQ workers. pnpm monorepo:

```
apps/api      NestJS backend (HTTP, WebSocket, queues, scheduler)
apps/web      React + Vite + TanStack Query
packages/shared  roles, enums, shared types
docs/         architecture, ADRs
```

Why: one team, one PostgreSQL, 20k tickets seed — a single deployable is plenty. Boundaries are kept strict so `mail` or `sla` workers can be extracted later.

## Backend layout (`apps/api/src`)

```
app/            AppModule wiring, Swagger, bootstrap
config/         typed config sections (db, jwt, mail, redis, sla) + env validation
common/         decorators, guards, pipes, interceptors, filters, middleware, errors (no domain imports)
infra/          database, queue, cache, clock (CLOCK token), request-context (no domain imports)
modules/<name>/ controllers, services, domain, repositories, dto, events, <name>.module.ts, index.ts
```

Modules: auth, users, groups, tickets, messages, routing, sla, macros, notifications, mail, realtime, reports, audit, health.

## Dependency rules
- `modules` → `infra`, `common`, `config`. Never the reverse.
- Other modules import only from `modules/<x>/index.ts`.
- Side effects (sla, notifications, audit, mail, realtime) subscribe to `tickets` domain events; `tickets` does not call them.
- Events are emitted only after the DB transaction commits.

```mermaid
graph TD
  tickets --> users & groups & routing & messages
  routing --> groups
  sla -. events .-> tickets
  notifications -. events .-> tickets
  audit -. events .-> tickets
  mail -. events .-> tickets
  realtime -. events .-> tickets
  reports --> tickets
  auth --> users
```

## Frontend layout (`apps/web/src`)
`app/` (router, providers), `features/<feature>/{components,hooks,api,model,pages}` with `index.ts` as public API, `shared/{ui,api-client,socket,lib}`. No root `components/` or `pages/`.

## Open decisions
- ORM: Prisma vs TypeORM (ADR-001 to write).
