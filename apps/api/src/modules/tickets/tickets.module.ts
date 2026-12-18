import { Module } from '@nestjs/common';
import { DbModule } from '../../infra/database/db.module.js';
import { TicketsController } from './tickets.controller.js';
import { TicketsService } from './tickets.service.js';

@Module({
  imports: [DbModule],
  controllers: [TicketsController],
  providers: [TicketsService],
})
export class TicketsModule {}
