# API contract (current milestone)

The web UI and `apps/api/test/step*.e2e-spec.ts` are written against this file. Change it first, then code and tests.

## Conventions
- Versioned routes live under `/v1`; `/health/*` has no version.
- Every response carries `X-Request-Id` (the incoming value is reused).
- Errors: `{ "code": string, "message": string, "details"?: unknown, "requestId": string }`.
- Validation errors: `400 VALIDATION_FAILED`, `details: [{ "field": string, "errors": string[] }]`; unknown fields are rejected.
- Put app-level setup (versioning, CORS) in `src/app/setup.ts` as `export function configureApp(app)` and call it from `main.ts`; the tests call it too.
- Password hashes are bcrypt (`bcryptjs`).

## Routes
| Method and path | Who | Success | Errors |
| --- | --- | --- | --- |
| GET `/health/live`, `/health/ready` | public | 200 | 503 |
| POST `/v1/auth/login` `{email,password}` | public | 200 `{accessToken, user}` | 401 `INVALID_CREDENTIALS` |
| GET `/v1/auth/me` | staff | 200 `user` | 401 `UNAUTHORIZED` |
| POST `/v1/tickets` `{email,name,subject,message}` | public | 201 `{number,subject,status,createdAt}` | 400 |
| GET `/v1/tickets?status&priority&page&limit` | staff | 200 `{items: Ticket[], total, page, limit}` | 401 |
| GET `/v1/tickets/:ref` | staff | 200 `TicketDetail` | 404 `TICKET_NOT_FOUND` |
| POST `/v1/tickets/:ref/messages` `{body,type}` | staff | 201 `Message` | 400, 404 |
| PATCH `/v1/tickets/:ref/status` `{status}` | staff | 200 `Ticket` | 409 `INVALID_STATUS_TRANSITION` |
| PATCH `/v1/tickets/:ref/priority` `{priority}` | staff | 200 `Ticket` | 400, 404 |
| PATCH `/v1/tickets/:ref/assignee` `{assigneeId}` | LEAD, ADMIN | 200 `Ticket` (`NEW` becomes `OPEN`) | 403, 404 |

`:ref` is the UUID or the number `HD-000123`.

Visibility: ADMIN sees every ticket; AGENT and LEAD only tickets of their groups. Anything else is `404`, never `403`.

## Shapes
```ts
user         = { id, email, name, role: 'AGENT' | 'LEAD' | 'ADMIN' }
Ticket       = { id, number: 'HD-000123', subject, status, priority,
                 customer: { email, name }, group: { id, name },
                 assignee: { id, name } | null, createdAt, updatedAt }
TicketDetail = Ticket & { messages: Message[] }   // oldest first
Message      = { id, authorType: 'CUSTOMER' | 'AGENT' | 'SYSTEM', type: 'PUBLIC' | 'INTERNAL', body, createdAt }
```

New tickets: status `NEW`, priority `NORMAL`, channel `WEB`, group = the default group; the first message is the form text, authored by the customer.

## Status transitions (also enforced by a DB trigger)
`NEW→OPEN,SOLVED` · `OPEN→PENDING,ON_HOLD,SOLVED` · `PENDING→OPEN,SOLVED` · `ON_HOLD→OPEN,SOLVED` · `SOLVED→OPEN,CLOSED` · `CLOSED` is final.

## Seeded logins (password `password123`)
`admin@helpdesk.local`, `lead1@helpdesk.local` … `lead3@…`, `agent1@helpdesk.local` … `agent15@…`
Demo accounts with the same password, all in the default group: `demo.admin@helpdesk.local`, `demo.lead@helpdesk.local`, `demo.agent@helpdesk.local`.
