import type { HealthResponse } from '@hackfusion/shared';
import { Controller, Get } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import { AppService } from './app.service.js';
import { Public } from './auth/actor.js';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Public()
  @SkipThrottle()
  @Get('health')
  health(): Promise<HealthResponse> {
    return this.appService.health();
  }
}
