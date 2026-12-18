import { Controller, Get } from '@nestjs/common';
import { HealthService } from './health.service.js';

@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get('live')
  live() {
    return this.healthService.getHealthStatus();
  }
  @Get('ready')
  ready() {
    return this.healthService.getHealthStatus();
  }
}
