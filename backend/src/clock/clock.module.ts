import { Body, Controller, Get, Global, Module, Put } from '@nestjs/common';
import { z } from 'zod';
import { Roles } from '../auth/actor.js';
import { ClockService } from './clock.service.js';

const setClockSchema = z.object({
  /** ISO 8601 with an offset, or null for real time. */
  now: z.iso.datetime({ offset: true }).nullable(),
});

@Roles('ADMIN')
@Controller('admin/clock')
export class ClockController {
  constructor(private readonly clock: ClockService) {}

  @Get()
  get() {
    return this.clock.state();
  }

  @Put()
  set(
    @Body({ schema: setClockSchema }) { now }: z.output<typeof setClockSchema>,
  ) {
    return this.clock.set(now === null ? null : new Date(now));
  }
}

@Global()
@Module({
  controllers: [ClockController],
  providers: [ClockService],
  exports: [ClockService],
})
export class ClockModule {}
