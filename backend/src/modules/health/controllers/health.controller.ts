import type { HealthResponse } from '@hackfusion/shared';
import { Controller, Get } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import { HealthService } from '../services/health.service.js';
import { Public } from '../../auth/decorators/actor.js';

@Controller()
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Public()
  @SkipThrottle()
  @Get('health')
  health(): Promise<HealthResponse> {
    return this.healthService.health();
  }
}
