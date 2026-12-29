import type { ClockState } from '@hackfusion/shared';
import {
  ForbiddenException,
  Inject,
  Injectable,
  type OnModuleInit,
} from '@nestjs/common';
import { ENV } from '../../../config/config.module.js';
import type { Env } from '../../../config/env.js';
import { PrismaService } from '../../../prisma/prisma.service.js';

/**
 * Time for case deadlines. Demos can shift it. Sign-in codes, sessions and link expiry must keep
 * using real time, so that moving this clock never affects security.
 */
@Injectable()
export class ClockService implements OnModuleInit {
  private offsetMs = 0;

  constructor(
    private readonly prisma: PrismaService,
    @Inject(ENV) private readonly env: Env,
  ) {}

  async onModuleInit() {
    if (!this.env.DEMO_CLOCK) return;
    const saved = await this.prisma.demoClock.findUnique({ where: { id: 1 } });
    this.offsetMs = (saved?.offsetSeconds ?? 0) * 1000;
  }

  now(): Date {
    return new Date(Date.now() + this.offsetMs);
  }

  state(): ClockState {
    return {
      now: this.now().toISOString(),
      simulated: this.offsetMs !== 0,
      enabled: this.env.DEMO_CLOCK,
    };
  }

  /** Null returns to real time. */
  async set(target: Date | null) {
    if (!this.env.DEMO_CLOCK) {
      throw new ForbiddenException('Set DEMO_CLOCK=true to use a demo clock');
    }
    const offsetSeconds = target
      ? Math.round((target.getTime() - Date.now()) / 1000)
      : 0;
    await this.prisma.demoClock.upsert({
      where: { id: 1 },
      create: { offsetSeconds },
      update: { offsetSeconds },
    });
    this.offsetMs = offsetSeconds * 1000;
    return this.state();
  }
}
