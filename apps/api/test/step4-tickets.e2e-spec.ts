import type { INestApplication } from '@nestjs/common';
import { createApp, http, loginAs } from './helpers/app.js';
import { createGroup, createTicket, createUser, db, resetDb, ticketRef } from './helpers/db.js';

describe('Step 4: tickets', () => {
  let app: INestApplication;
  let general: { id: string };
  let billing: { id: string };
  let agent: { Authorization: string };
  let admin: { Authorization: string };

  beforeAll(async () => {
    app = await createApp();
  });
  beforeEach(async () => {
    await resetDb();
    general = await createGroup('General', true);
    billing = await createGroup('Billing');
    await createUser('agent@helpdesk.local', 'AGENT', general.id);
    await createUser('admin@helpdesk.local', 'ADMIN');
    agent = await loginAs(app, 'agent@helpdesk.local');
    admin = await loginAs(app, 'admin@helpdesk.local');
  });
  afterAll(async () => {
    await app?.close();
    await db.$disconnect();
  });

  it('creates a ticket from the public form', async () => {
    const res = await http(app)
      .post('/v1/tickets')
      .send({ email: 'new@example.com', name: 'New', subject: 'Cannot pay', message: 'Card declined' })
      .expect(201);
    expect(res.body).toMatchObject({ number: expect.stringMatching(/^HD-\d{6}$/), status: 'NEW' });
    expect(res.body).not.toHaveProperty('assignee');
    const saved = await db.ticket.findFirstOrThrow({ include: { messages: true } });
    expect(saved.groupId).toBe(general.id);
    expect(saved.messages).toHaveLength(1);
  });

  it('lists only tickets of the agent groups, everything for admin', async () => {
    await createTicket(general.id);
    await createTicket(billing.id);
    const mine = await http(app).get('/v1/tickets').set(agent).expect(200);
    expect(mine.body).toMatchObject({ total: 1, page: 1 });
    const all = await http(app).get('/v1/tickets').set(admin).expect(200);
    expect(all.body.total).toBe(2);
  });

  it('filters and paginates', async () => {
    await createTicket(general.id);
    await createTicket(general.id);
    const page = await http(app).get('/v1/tickets?limit=1&page=2&status=NEW').set(agent).expect(200);
    expect(page.body).toMatchObject({ total: 2, page: 2, limit: 1 });
    expect(page.body.items).toHaveLength(1);
    await http(app).get('/v1/tickets?status=BROKEN').set(agent).expect(400);
  });

  it('gets a ticket by number and by id', async () => {
    const ticket = await createTicket(general.id);
    for (const ref of [ticket.id, ticketRef(ticket)]) {
      const res = await http(app).get(`/v1/tickets/${ref}`).set(agent).expect(200);
      expect(res.body).toMatchObject({ number: ticketRef(ticket), messages: [{ authorType: 'CUSTOMER' }] });
    }
  });

  it("hides another group's ticket behind 404 on every route", async () => {
    const ref = ticketRef(await createTicket(billing.id));
    const res = await http(app).get(`/v1/tickets/${ref}`).set(agent).expect(404);
    expect(res.body.code).toBe('TICKET_NOT_FOUND');
    await http(app).patch(`/v1/tickets/${ref}/status`).set(agent).send({ status: 'SOLVED' }).expect(404);
    await http(app).post(`/v1/tickets/${ref}/messages`).set(agent).send({ body: 'x', type: 'PUBLIC' }).expect(404);
  });

  it('adds an agent message and records the first response only for PUBLIC', async () => {
    const ticket = await createTicket(general.id);
    const url = `/v1/tickets/${ticketRef(ticket)}/messages`;
    const saved = () => db.ticket.findUniqueOrThrow({ where: { id: ticket.id } });

    await http(app).post(url).set(agent).send({ body: 'note', type: 'INTERNAL' }).expect(201);
    expect((await saved()).firstRespondedAt).toBeNull();
    await http(app).post(url).set(agent).send({ body: 'hello', type: 'PUBLIC' }).expect(201);
    expect((await saved()).firstRespondedAt).not.toBeNull();
    await http(app).post(url).set(agent).send({ body: '', type: 'PUBLIC' }).expect(400);
  });

  it('changes status and priority and refuses invalid transitions', async () => {
    const url = `/v1/tickets/${ticketRef(await createTicket(general.id))}`;
    const conflict = await http(app).patch(`${url}/status`).set(agent).send({ status: 'PENDING' }).expect(409);
    expect(conflict.body.code).toBe('INVALID_STATUS_TRANSITION');
    const solved = await http(app).patch(`${url}/status`).set(agent).send({ status: 'SOLVED' }).expect(200);
    expect(solved.body.status).toBe('SOLVED');
    const urgent = await http(app).patch(`${url}/priority`).set(agent).send({ priority: 'URGENT' }).expect(200);
    expect(urgent.body.priority).toBe('URGENT');
  });
});
