import { Controller, HttpCode, Post } from '@nestjs/common';
import { Roles } from '../../auth/decorators/actor.js';
import { DeadlineChecksService } from '../services/deadline-checks.service.js';

@Controller()
export class DeadlineChecksController {
  constructor(private readonly checks: DeadlineChecksService) {}

  /** Runs the minute-by-minute checks now. Useful right after moving the demo clock. */
  @Roles('ADMIN')
  @HttpCode(200)
  @Post('admin/deadline-checks')
  runChecks() {
    return this.checks.run();
  }
}
