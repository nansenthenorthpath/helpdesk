import { ConflictException, Injectable } from '@nestjs/common';
import type { AuthUser } from '../../common/decorators/current-user.decorator.js';
import type { Prisma, TicketStatus } from '../../generated/prisma/client.js';
import { PrismaService } from '../../infra/database/prisma.service.js';
import { CreateMessageDto } from './dto/create-message.dto.js';
import { CreateTicketDto } from './dto/create-ticket.dto.js';
import { ListTicketsDto } from './dto/list-tickets.dto.js';
import { UpdatePriorityDto } from './dto/update-priority.dto.js';
import { visibleTo } from './ticket-access.guard.js';

const ALLOWED_TRANSITIONS: Record<TicketStatus, TicketStatus[]> = {
  NEW: ['OPEN', 'SOLVED'],
  OPEN: ['PENDING', 'ON_HOLD', 'SOLVED'],
  PENDING: ['OPEN', 'SOLVED'],
  ON_HOLD: ['OPEN', 'SOLVED'],
  SOLVED: ['OPEN', 'CLOSED'],
  CLOSED: [],
};

const ticketInclude = {
  customer: { select: { email: true, name: true } },
  group: { select: { id: true, name: true } },
  assignee: { select: { id: true, name: true } },
} satisfies Prisma.TicketInclude;

const messageFields = {
  id: true,
  authorType: true,
  type: true,
  body: true,
  createdAt: true,
} satisfies Prisma.MessageSelect;

type TicketRow = Prisma.TicketGetPayload<{ include: typeof ticketInclude }>;

const formatNumber = (number: number) => `HD-${String(number).padStart(6, '0')}`;

function toTicket(row: TicketRow) {
  const { id, subject, status, priority, customer, group, assignee, createdAt, updatedAt } = row;
  return {
    id,
    number: formatNumber(row.number),
    subject,
    status,
    priority,
    customer,
    group,
    assignee,
    createdAt,
    updatedAt,
  };
}

@Injectable()
export class TicketsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateTicketDto) {
    const group = await this.prisma.group.findFirstOrThrow({ where: { isDefault: true } });
    const customer = await this.prisma.customer.upsert({
      where: { email: dto.email },
      update: {},
      create: { email: dto.email, name: dto.name },
    });
    const ticket = await this.prisma.ticket.create({
      data: {
        subject: dto.subject,
        groupId: group.id,
        customerId: customer.id,
        messages: {
          create: { authorType: 'CUSTOMER', authorCustomerId: customer.id, body: dto.message },
        },
      },
    });

    return {
      number: formatNumber(ticket.number),
      subject: ticket.subject,
      status: ticket.status,
      createdAt: ticket.createdAt,
    };
  }

  async findAll(query: ListTicketsDto, user: AuthUser) {
    const { status, priority, page, limit } = query;
    const where = { ...visibleTo(user), status, priority };
    const [rows, total] = await Promise.all([
      this.prisma.ticket.findMany({
        where,
        include: ticketInclude,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.ticket.count({ where }),
    ]);
    return { items: rows.map(toTicket), total, page, limit };
  }

  async findOne(id: string) {
    const row = await this.prisma.ticket.findUniqueOrThrow({
      where: { id },
      include: {
        ...ticketInclude,
        messages: { select: messageFields, orderBy: { createdAt: 'asc' } },
      },
    });
    return { ...toTicket(row), messages: row.messages };
  }

  async addMessage(ticketId: string, dto: CreateMessageDto, user: AuthUser) {
    const message = await this.prisma.message.create({
      data: { ticketId, body: dto.body, type: dto.type, authorType: 'AGENT', authorUserId: user.id },
      select: messageFields,
    });
    if (dto.type === 'PUBLIC') {
      await this.prisma.ticket.updateMany({
        where: { id: ticketId, firstRespondedAt: null },
        data: { firstRespondedAt: message.createdAt },
      });
    }
    return message;
  }

  async updateStatus(id: string, status: TicketStatus) {
    const ticket = await this.prisma.ticket.findUniqueOrThrow({ where: { id } });
    if (!ALLOWED_TRANSITIONS[ticket.status].includes(status)) {
      throw new ConflictException({
        code: 'INVALID_STATUS_TRANSITION',
        message: `Cannot change status from ${ticket.status} to ${status}`,
      });
    }
    const row = await this.prisma.ticket.update({
      where: { id },
      data: {
        status,
        ...(status === 'SOLVED' && { solvedAt: new Date() }),
        ...(status === 'CLOSED' && { closedAt: new Date() }),
      },
      include: ticketInclude,
    });
    return toTicket(row);
  }

  async updatePriority(id: string, dto: UpdatePriorityDto) {
    const row = await this.prisma.ticket.update({
      where: { id },
      data: { priority: dto.priority },
      include: ticketInclude,
    });
    return toTicket(row);
  }
}
