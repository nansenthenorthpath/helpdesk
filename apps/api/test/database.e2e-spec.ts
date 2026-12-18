import { createGroup, createTicket, createUser, db, resetDb } from './helpers/db.js';

describe('Database invariants', () => {
  beforeEach(resetDb);
  afterAll(() => db.$disconnect());

  it('numbers tickets sequentially, also when created concurrently', async () => {
    const group = await createGroup('General', true);
    await createTicket(group.id);
    const tickets = await Promise.all(Array.from({ length: 10 }, () => createTicket(group.id)));
    expect(new Set(tickets.map((t) => t.number)).size).toBe(10);
  });

  it('treats emails as case-insensitive', async () => {
    await createUser('agent@helpdesk.local', 'AGENT');
    await expect(createUser('AGENT@helpdesk.local', 'AGENT')).rejects.toThrow();
  });

  it('allows only one default group', async () => {
    await createGroup('General', true);
    await expect(createGroup('Billing', true)).rejects.toThrow();
  });

  it('rejects a forbidden status transition and keeps CLOSED final', async () => {
    const group = await createGroup('General', true);
    const ticket = await createTicket(group.id);
    const set = (status: 'OPEN' | 'PENDING' | 'SOLVED' | 'CLOSED') =>
      db.ticket.update({ where: { id: ticket.id }, data: { status } });

    await expect(set('PENDING')).rejects.toThrow();
    await set('SOLVED');
    await set('CLOSED');
    await expect(set('OPEN')).rejects.toThrow();
  });

  it('accepts CSAT ratings only from 1 to 5', async () => {
    const group = await createGroup('General', true);
    const ticket = await createTicket(group.id);
    await expect(
      db.csatRating.create({ data: { ticketId: ticket.id, tokenHash: 'h', expiresAt: new Date(), rating: 6 } }),
    ).rejects.toThrow();
  });
});
