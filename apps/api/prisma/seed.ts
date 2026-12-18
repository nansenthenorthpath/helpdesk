import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import bcrypt from 'bcryptjs';
import { PrismaClient, type Prisma } from '../src/generated/prisma/client.js';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

const TICKETS = Number(process.env.SEED_TICKETS ?? 20_000);
const CUSTOMERS = 2_000;
const DAY = 86_400_000;
let state = 42;
const random = () => (state = (state * 48_271) % 2_147_483_647) / 2_147_483_647;
const pick = <T>(items: readonly T[]): T => items[Math.floor(random() * items.length)]!;

async function inChunks<T>(rows: T[], insert: (chunk: T[]) => Promise<unknown>) {
  for (let i = 0; i < rows.length; i += 2_000) await insert(rows.slice(i, i + 2_000));
}

async function ensureDemoAccounts() {
  const group = await prisma.group.findFirstOrThrow({ where: { isDefault: true } });
  const passwordHash = await bcrypt.hash('password123', 10);
  for (const role of ['ADMIN', 'LEAD', 'AGENT'] as const) {
    const email = `demo.${role.toLowerCase()}@helpdesk.local`;
    await prisma.user.upsert({
      where: { email },
      update: {},
      create: {
        email,
        name: `Demo ${role.toLowerCase()}`,
        role,
        passwordHash,
        availability: 'AVAILABLE',
        ...(role !== 'ADMIN' && {
          memberships: { create: { groupId: group.id, role: role === 'LEAD' ? 'LEAD' : 'MEMBER' } },
        }),
      },
    });
  }
}

async function main() {
  if ((await prisma.user.count()) > 0) return console.log('Seed skipped: data already present');

  const policy = await prisma.slaPolicy.create({
    data: {
      name: 'Standard',
      targets: {
        create: [
          { priority: 'LOW', firstResponseMinutes: 480, resolutionMinutes: 2400 },
          { priority: 'NORMAL', firstResponseMinutes: 240, resolutionMinutes: 1440 },
          { priority: 'HIGH', firstResponseMinutes: 120, resolutionMinutes: 480 },
          { priority: 'URGENT', firstResponseMinutes: 60, resolutionMinutes: 240 },
        ],
      },
    },
  });

  const groups = [];
  const definitions = [
    { name: 'General', timezone: 'Europe/Kyiv', isDefault: true, holiday: '2026-08-24' },
    { name: 'Billing', timezone: 'Europe/London', isDefault: false, holiday: '2026-12-25' },
    { name: 'Technical', timezone: 'America/New_York', isDefault: false, holiday: '2026-11-26' },
  ];
  for (const { holiday, ...definition } of definitions) {
    groups.push(
      await prisma.group.create({
        data: {
          ...definition,
          slaPolicyId: policy.id,
          workingHours: { create: [1, 2, 3, 4, 5].map((weekday) => ({ weekday, startMin: 540, endMin: 1080 })) },
          holidays: { create: [{ date: new Date(holiday), name: 'Public holiday' }] },
        },
      }),
    );
  }

  const passwordHash = await bcrypt.hash('password123', 10);
  const staff = async (email: string, name: string, role: 'AGENT' | 'LEAD' | 'ADMIN', groupId?: string) =>
    prisma.user.create({
      data: {
        email,
        name,
        role,
        passwordHash,
        availability: 'AVAILABLE',
        ...(groupId && { memberships: { create: { groupId, role: role === 'LEAD' ? 'LEAD' : 'MEMBER' } } }),
      },
    });
  await staff('admin@helpdesk.local', 'Admin', 'ADMIN');
  for (const [i, group] of groups.entries()) await staff(`lead${i + 1}@helpdesk.local`, `Lead ${i + 1}`, 'LEAD', group.id);
  const agents: { id: string; groupId: string }[] = [];
  for (let i = 0; i < 15; i++) {
    const groupId = groups[i % 3]!.id;
    const user = await staff(`agent${i + 1}@helpdesk.local`, `Agent ${i + 1}`, 'AGENT', groupId);
    agents.push({ id: user.id, groupId });
  }

  await prisma.routingRule.createMany({
    data: [
      { name: 'Payments', position: 1, keywords: ['payment', 'invoice', 'refund'], groupId: groups[1]!.id, addTags: ['billing'] },
      { name: 'Bugs', position: 2, keywords: ['error', 'crash', 'bug'], groupId: groups[2]!.id, setPriority: 'HIGH' },
    ],
  });
  await prisma.macro.create({
    data: { name: 'Greeting', body: 'Hello {{customer.name}}, ticket {{ticket.number}} is with {{agent.name}}.' },
  });

  const customers = Array.from({ length: CUSTOMERS }, (_, i) => ({
    id: randomUUID(),
    email: `customer${i + 1}@example.com`,
    name: `Customer ${i + 1}`,
  }));
  await inChunks(customers, (data) => prisma.customer.createMany({ data }));

  const subjects = ['Payment failed', 'Cannot log in', 'App crash on start', 'Refund request', 'Question about plan', 'Invoice missing'];
  const statuses = ['NEW', 'OPEN', 'PENDING', 'ON_HOLD', 'SOLVED', 'CLOSED', 'CLOSED', 'CLOSED', 'SOLVED'] as const;
  const tickets: Prisma.TicketCreateManyInput[] = [];
  const messages: Prisma.MessageCreateManyInput[] = [];
  const ratings: Prisma.CsatRatingCreateManyInput[] = [];
  const audit: Prisma.AuditLogCreateManyInput[] = [];
  const now = Date.now();

  for (let i = 0; i < TICKETS; i++) {
    const id = randomUUID();
    const createdAt = new Date(now - ((TICKETS - i) / TICKETS) * 180 * DAY);
    const status = pick(statuses);
    const group = pick(groups);
    const customer = pick(customers);
    const agent = status === 'NEW' ? null : pick(agents.filter((a) => a.groupId === group.id));
    const done = status === 'SOLVED' || status === 'CLOSED';
    const later = (hours: number) => new Date(Math.min(now, createdAt.getTime() + hours * 3_600_000));
    tickets.push({
      id,
      subject: pick(subjects),
      status,
      priority: pick(['LOW', 'NORMAL', 'NORMAL', 'HIGH', 'URGENT'] as const),
      channel: pick(['WEB', 'EMAIL'] as const),
      customerId: customer.id,
      groupId: group.id,
      assigneeId: agent?.id ?? null,
      createdAt,
      updatedAt: later(30),
      firstRespondedAt: agent ? later(2) : null,
      solvedAt: done ? later(24) : null,
      closedAt: status === 'CLOSED' ? later(96) : null,
    });
    messages.push({ ticketId: id, authorType: 'CUSTOMER', authorCustomerId: customer.id, body: 'I need help with this.', createdAt });
    audit.push({ ticketId: id, action: 'ticket.created', createdAt });
    if (agent) {
      messages.push({ ticketId: id, authorType: 'AGENT', authorUserId: agent.id, body: 'Thanks, we are looking into it.', createdAt: later(2) });
    }
    if (done && random() < 0.4) {
      ratings.push({
        ticketId: id,
        tokenHash: randomUUID(),
        expiresAt: later(24 + 168),
        rating: 1 + Math.floor(random() * 5),
        ratedAt: later(30),
      });
    }
  }

  await inChunks(tickets, (data) => prisma.ticket.createMany({ data }));
  await inChunks(messages, (data) => prisma.message.createMany({ data }));
  await inChunks(ratings, (data) => prisma.csatRating.createMany({ data }));
  await inChunks(audit, (data) => prisma.auditLog.createMany({ data }));
  console.log(`Seeded ${groups.length} groups, 19 users, ${CUSTOMERS} customers, ${TICKETS} tickets`);
}

await main()
  .then(ensureDemoAccounts)
  .finally(() => prisma.$disconnect());
