import { Body, Controller, Get, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { CurrentUser, type AuthUser } from '../../common/decorators/current-user.decorator.js';
import { Public } from '../../common/decorators/public.decorator.js';
import { CreateMessageDto } from './dto/create-message.dto.js';
import { CreateTicketDto } from './dto/create-ticket.dto.js';
import { ListTicketsDto } from './dto/list-tickets.dto.js';
import { UpdatePriorityDto } from './dto/update-priority.dto.js';
import { UpdateStatusDto } from './dto/update-status.dto.js';
import { TicketAccessGuard } from './ticket-access.guard.js';
import { TicketId } from './ticket-id.decorator.js';
import { TicketsService } from './tickets.service.js';

@Controller({ path: 'tickets', version: '1' })
export class TicketsController {
  constructor(private readonly ticketsService: TicketsService) {}

  @Public()
  @Post()
  create(@Body() dto: CreateTicketDto) {
    return this.ticketsService.create(dto);
  }

  @Get()
  findAll(@Query() query: ListTicketsDto, @CurrentUser() user: AuthUser) {
    return this.ticketsService.findAll(query, user);
  }

  @Get(':ref')
  @UseGuards(TicketAccessGuard)
  findOne(@TicketId() id: string) {
    return this.ticketsService.findOne(id);
  }

  @Post(':ref/messages')
  @UseGuards(TicketAccessGuard)
  addMessage(
    @TicketId() id: string,
    @Body() dto: CreateMessageDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.ticketsService.addMessage(id, dto, user);
  }

  @Patch(':ref/status')
  @UseGuards(TicketAccessGuard)
  updateStatus(@TicketId() id: string, @Body() dto: UpdateStatusDto) {
    return this.ticketsService.updateStatus(id, dto.status);
  }

  @Patch(':ref/priority')
  @UseGuards(TicketAccessGuard)
  updatePriority(@TicketId() id: string, @Body() dto: UpdatePriorityDto) {
    return this.ticketsService.updatePriority(id, dto);
  }
}
