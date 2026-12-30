import { ConflictException, Injectable, Logger } from '@nestjs/common';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Actor } from '../../auth/decorators/actor.js';
import { activeStaff } from '../../case-core/assignment.js';
import { notify, recordHistory } from '../../case-core/case-events.js';
import { lockCase } from '../../case-core/case-lock.js';
import { FINISHED_CASE, OPEN_TASK } from '../../case-core/case-status.js';
import { ClockService } from '../../clock/services/clock.service.js';
import { answerBy, planResult } from '../domain/plan-result.js';
import { openDepartments, supervisorsOf } from './plan-people.js';

type Tx = Prisma.TransactionClient;

/**
 * Asks the departments of a case to agree on the order of work, and ends the question. The
 * suggested order applies in the meantime, so no work ever waits for an answer.
 */
@Injectable()
export class PlanRoundsService {
  private readonly logger = new Logger(PlanRoundsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: ClockService,
  ) {}

  /** Call after the order changed, with the case locked. Does nothing for a single department. */
  async open(tx: Tx, actor: Actor, grievanceId: string) {
    const departmentIds = await openDepartments(tx, grievanceId);
    const current = await tx.workPlan.findUnique({ where: { grievanceId } });
    // A senior officer is about to decide, and sees the new order when doing so.
    if (departmentIds.length < 2 || current?.status === 'DISPUTED') return;

    const now = this.clock.now();
    const tasks = await tx.departmentTask.findMany({
      where: { grievanceId, status: { in: [...OPEN_TASK] } },
      select: { priority: true },
    });
    const next = {
      status: 'OPEN' as const,
      round: (current?.round ?? 0) + 1,
      endsAt: answerBy(
        now,
        tasks.map(({ priority }) => priority),
        current?.status === 'OPEN' ? current.endsAt : null,
      ),
      settledAt: null,
      decidedById: null,
      decisionReason: null,
    };
    await tx.workPlan.upsert({
      where: { grievanceId },
      create: { grievanceId, ...next },
      update: next,
    });
    // Whoever suggests an order for a department agrees with it.
    const own =
      actor.role === 'SUPERVISOR' &&
      departmentIds.find((id) => id === actor.departmentId);
    if (own) {
      await tx.planAnswer.create({
        data: {
          grievanceId,
          round: next.round,
          departmentId: own,
          userId: actor.userId,
          agree: true,
          createdAt: now,
        },
      });
    }
    await notify(
      tx,
      await supervisorsOf(
        tx,
        departmentIds.filter((id) => id !== own),
      ),
      {
        topic: 'plan.answer-needed',
        key: `${grievanceId}:${next.round}`,
        grievanceId,
      },
    );
  }

  /** Only a senior officer changes an order that waits for one, or that one has decided. */
  async assertMayChange(tx: Tx, actor: Actor, grievanceId: string) {
    if (actor.role === 'SENIOR_OFFICER') return;
    const plan = await tx.workPlan.findUnique({ where: { grievanceId } });
    if (plan?.status === 'DISPUTED' || plan?.status === 'DECIDED') {
      throw new ConflictException('A senior officer decides this order');
    }
  }

  /** Ends every question whose time is over. Safe to run any number of times. */
  async closeEnded(): Promise<number> {
    const ended = await this.prisma.workPlan.findMany({
      where: {
        status: 'OPEN',
        endsAt: { lte: this.clock.now() },
        grievance: { status: { notIn: [...FINISHED_CASE] } },
      },
      select: { grievanceId: true },
    });
    let closed = 0;
    for (const { grievanceId } of ended) {
      try {
        const done = await this.prisma.$transaction(async (tx) => {
          await lockCase(tx, grievanceId);
          return this.settle(tx, grievanceId);
        });
        if (done) closed++;
      } catch (error) {
        this.logger.error(
          `Order of work for case ${grievanceId} could not be closed: ${String(error)}`,
        );
      }
    }
    return closed;
  }

  /** The caller holds the case lock. */
  async settle(tx: Tx, grievanceId: string): Promise<boolean> {
    const plan = await tx.workPlan.findUniqueOrThrow({
      where: { grievanceId },
      include: { answers: true },
    });
    if (plan.status !== 'OPEN') return false;
    const now = this.clock.now();
    const departmentIds = await openDepartments(tx, grievanceId);
    const status = planResult({
      departmentIds,
      answers: plan.answers.filter(({ round }) => round === plan.round),
      ended: plan.endsAt <= now,
    });
    if (status === 'OPEN') return false;
    await tx.workPlan.update({
      where: { grievanceId },
      data: { status, settledAt: status === 'AGREED' ? now : null },
    });
    const key = `${grievanceId}:${plan.round}`;
    if (status === 'DISPUTED') {
      await this.askSeniorOfficers(tx, grievanceId, key);
    } else if (departmentIds.length > 1) {
      await recordHistory(
        tx,
        await tx.grievance.findUniqueOrThrow({ where: { id: grievanceId } }),
        now,
        'ORDER_SETTLED',
        'The departments agreed on the order of work.',
      );
      await notify(tx, await supervisorsOf(tx, departmentIds), {
        topic: 'plan.agreed',
        key,
        grievanceId,
      });
    }
    return true;
  }

  private async askSeniorOfficers(tx: Tx, grievanceId: string, key: string) {
    const seniors = await activeStaff(tx, 'SENIOR_OFFICER');
    // Nobody can decide yet, so make sure a person notices.
    const people =
      seniors.length > 0 ? seniors : await activeStaff(tx, 'ADMIN');
    await notify(
      tx,
      people.map(({ id }) => id),
      {
        topic: seniors.length > 0 ? 'plan.disputed' : 'senior-officer.missing',
        key,
        grievanceId,
      },
    );
  }
}
