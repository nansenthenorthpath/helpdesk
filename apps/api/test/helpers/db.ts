import { PrismaPg } from '@prisma/adapter-pg';
import bcrypt from 'bcryptjs';
import { PrismaClient, type UserRole } from '../../src/generated/prisma/client.js';
import { testEnv } from './env.js';

export const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: testEnv.DATABASE_URL }) });

export async function resetDb() {
  await db.$executeRawUnsafe('TRUNCATE users, customers, groups, sla_policies, macros RESTART IDENTITY CASCADE');
}

export const PASSWORD = 'password123';

export async function createGroup(name: string, isDefault = false) {
  return db.group.create({ data: { name, isDefault, timezone: 'Europe/Kyiv' } });
}

export async function createUser(email: string, role: UserRole, groupId?: string) {
  return db.user.create({
    data: {
      email,
      name: email.split('@')[0]!,
      role,
      passwordHash: await bcrypt.hash(PASSWORD, 4),
      ...(groupId && { memberships: { create: { groupId } } }),
    },
  });
}

export async function createTicket(groupId: string, subject = 'Payment failed') {
  const customer = await db.customer.upsert({
    where: { email: 'kate@example.com' },
    update: {},
    create: { email: 'kate@example.com', name: 'Kate' },
  });
  return db.ticket.create({
    data: {
      subject,
      groupId,
      customerId: customer.id,
      messages: { create: { authorType: 'CUSTOMER', authorCustomerId: customer.id, body: 'Help me' } },
    },
  });
}

export const ticketRef = (ticket: { number: number }) => `HD-${String(ticket.number).padStart(6, '0')}`;
