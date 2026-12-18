import { CanActivate, ExecutionContext, Injectable, NotFoundException } from '@nestjs/common';
import type { AuthUser } from '../../common/decorators/current-user.decorator.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../infra/database/prisma.service.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NUMBER = /^HD-(\d{6,9})$/;

export function visibleTo(user: AuthUser): Prisma.TicketWhereInput {
  if (user.role === 'ADMIN') return {};
  return { group: { members: { some: { userId: user.id } } } };
}

@Injectable()
export class TicketAccessGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest();
    const ref: string = request.params.ref;

    const number = NUMBER.exec(ref)?.[1];
    const byRef = number ? { number: Number(number) } : UUID.test(ref) ? { id: ref } : null;

    const ticket =
      byRef &&
      (await this.prisma.ticket.findFirst({
        where: { ...byRef, ...visibleTo(request.user) },
        select: { id: true },
      }));
    if (!ticket) {
      throw new NotFoundException({ code: 'TICKET_NOT_FOUND', message: 'Ticket not found' });
    }

    request.ticketId = ticket.id;
    return true;
  }
}
