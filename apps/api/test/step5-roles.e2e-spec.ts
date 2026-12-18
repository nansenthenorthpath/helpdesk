import type { INestApplication } from '@nestjs/common';
import { createApp, http, loginAs } from './helpers/app.js';
import { createGroup, createTicket, createUser, db, resetDb, ticketRef } from './helpers/db.js';

describe('Step 5: roles and assignment', () => {
  let app: INestApplication;
  let url: string;
  let agentId: string;

  beforeAll(async () => {
    app = await createApp();
  });
  beforeEach(async () => {
    await resetDb();
    const group = await createGroup('General', true);
    agentId = (await createUser('agent@helpdesk.local', 'AGENT', group.id)).id;
    await createUser('lead@helpdesk.local', 'LEAD', group.id);
    await createUser('admin@helpdesk.local', 'ADMIN');
    url = `/v1/tickets/${ticketRef(await createTicket(group.id))}/assignee`;
  });
  afterAll(async () => {
    await app?.close();
    await db.$disconnect();
  });

  it('forbids an agent to assign tickets', async () => {
    const agent = await loginAs(app, 'agent@helpdesk.local');
    await http(app).patch(url).set(agent).send({ assigneeId: agentId }).expect(403);
  });

  it.each(['lead@helpdesk.local', 'admin@helpdesk.local'])('lets %s assign and opens a NEW ticket', async (email) => {
    const auth = await loginAs(app, email);
    const res = await http(app).patch(url).set(auth).send({ assigneeId: agentId }).expect(200);
    expect(res.body).toMatchObject({ status: 'OPEN', assignee: { id: agentId } });
  });
});
