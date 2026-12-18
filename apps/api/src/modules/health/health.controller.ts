import { Public } from '../../common/decorators/public.decorator.js';
import { Controller, Get } from '@nestjs/common';
import { HealthService } from './health.service.js';

@Public()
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
