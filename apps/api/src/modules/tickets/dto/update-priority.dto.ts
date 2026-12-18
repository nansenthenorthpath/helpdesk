import { IsEnum } from 'class-validator';
import { TicketPriority } from '../../../generated/prisma/client.js';

export class UpdatePriorityDto {
  @IsEnum(TicketPriority)
  priority: TicketPriority;
}
