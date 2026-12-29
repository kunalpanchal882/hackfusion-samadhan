import { Inject, Injectable, Logger } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import {
  TRIAGE_INTERVAL_MS,
  TRIAGE_LEASE_MS,
  TRIAGE_RETRY_AFTER_MS,
} from '../../../constants/triage.js';
import { ENV } from '../../../config/config.module.js';
import type { Env } from '../../../config/env.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { TRIAGE_TRIGGER } from '../../case-core/case-events.js';
import { TriageService } from './triage.service.js';

/** Works through submitted cases. `AgentRun` is the queue. */
@Injectable()
export class TriageWorkerService {
  private readonly logger = new Logger(TriageWorkerService.name);
  private running = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly triage: TriageService,
    @Inject(ENV) private readonly env: Env,
  ) {}

  @Interval(TRIAGE_INTERVAL_MS)
  async onInterval() {
    // Tests call `run` themselves, so timing never decides their result.
    if (this.env.NODE_ENV === 'test' || this.running) return;
    this.running = true;
    try {
      while (await this.run());
    } catch (error) {
      this.logger.error(`Triage worker failed: ${(error as Error).name}`);
    } finally {
      this.running = false;
    }
  }

  /** Handles one case. Returns false when nothing is waiting. */
  async run(): Promise<boolean> {
    const leaseUntil = new Date(Date.now() + TRIAGE_LEASE_MS);
    const [run] = await this.prisma.$queryRaw<
      { id: string; grievanceId: string; attempts: number }[]
    >`
      UPDATE "AgentRun"
      SET status = 'RUNNING', attempts = attempts + 1, "leaseUntil" = ${leaseUntil},
          "startedAt" = coalesce("startedAt", now())
      WHERE id = (
        SELECT id FROM "AgentRun"
        WHERE trigger = ${TRIAGE_TRIGGER}
          AND ((status = 'QUEUED' AND "nextAttemptAt" <= now())
            OR (status = 'RUNNING' AND "leaseUntil" < now()))
        ORDER BY "createdAt" LIMIT 1 FOR UPDATE SKIP LOCKED
      )
      RETURNING id, "grievanceId", attempts`;
    if (!run) return false;
    try {
      // A new attempt replaces the steps of an interrupted one.
      if (run.attempts > 1) await this.clearSteps(run.id);
      await this.triage.run(run.id, run.grievanceId);
      await this.finish(run.id, null, null);
    } catch (error) {
      const name = error instanceof Error ? error.name : 'UnknownError';
      this.logger.warn(`Triage run ${run.id} failed: ${name}`);
      const wait = TRIAGE_RETRY_AFTER_MS[run.attempts - 1];
      await this.finish(
        run.id,
        name,
        wait === undefined ? null : new Date(Date.now() + wait),
      );
    }
    return true;
  }

  /** Audit rows keep pointing at a finished step, so those steps stay. */
  private async clearSteps(runId: string) {
    const unused = {
      runId,
      actions: { none: {} },
      alerts: { none: {} },
      resolutions: { none: {} },
    };
    await this.prisma.$transaction(async (tx) => {
      await tx.retrievedCase.deleteMany({ where: { step: unused } });
      await tx.agentStep.deleteMany({ where: unused });
    });
  }

  private async finish(id: string, error: string | null, retryAt: Date | null) {
    await this.prisma.agentRun.update({
      where: { id },
      data: {
        status: !error ? 'SUCCEEDED' : retryAt ? 'QUEUED' : 'FAILED',
        lastError: error,
        nextAttemptAt: retryAt,
        leaseUntil: null,
        ...(!retryAt && { finishedAt: new Date() }),
      },
    });
  }
}
