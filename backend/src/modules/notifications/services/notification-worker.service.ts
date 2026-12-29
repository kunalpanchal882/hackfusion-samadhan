import { Inject, Injectable, Logger } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import { ENV } from '../../../config/config.module.js';
import type { Env } from '../../../config/env.js';
import { DISPATCH_INTERVAL_MS } from '../../../constants/notifications/delivery.js';
import { DeliveryService } from './delivery.service.js';
import { DispatchService } from './dispatch.service.js';

@Injectable()
export class NotificationWorkerService {
  private readonly logger = new Logger(NotificationWorkerService.name);
  private running = false;

  constructor(
    private readonly dispatch: DispatchService,
    private readonly delivery: DeliveryService,
    @Inject(ENV) private readonly env: Env,
  ) {}

  @Interval(DISPATCH_INTERVAL_MS)
  async onInterval() {
    // Tests call `run` themselves, so timing never decides their result.
    if (this.env.NODE_ENV === 'test' || this.running) return;
    this.running = true;
    try {
      await this.run();
    } catch (error) {
      this.logger.error(`Notification worker failed: ${String(error)}`);
    } finally {
      this.running = false;
    }
  }

  async run() {
    await this.dispatch.run();
    await this.delivery.run();
  }
}
