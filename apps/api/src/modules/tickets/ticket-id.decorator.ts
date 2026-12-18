import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export const TicketId = createParamDecorator(
  (_data: unknown, context: ExecutionContext) => context.switchToHttp().getRequest().ticketId,
);
