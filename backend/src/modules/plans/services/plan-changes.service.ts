import type { changePlanSchema } from '@hackfusion/shared';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { z } from 'zod';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Actor } from '../../auth/decorators/actor.js';
import { assertCaseVisible, caseScope } from '../../case-core/case-access.js';
import {
  notify,
  recordAudit,
  recordHistory,
} from '../../case-core/case-events.js';
import { lockCase } from '../../case-core/case-lock.js';
import { isFinished, OPEN_TASK } from '../../case-core/case-status.js';
import { alignPriorities } from '../../case-core/task-priorities.js';
import { ClockService } from '../../clock/services/clock.service.js';
import { hasCycle } from '../../tasks/domain/task-graph.js';
import { openDepartments, supervisorsOf } from './plan-people.js';
import { PlanRoundsService } from './plan-rounds.service.js';

type Tx = Prisma.TransactionClient;
type Change = z.output<typeof changePlanSchema>;

const isOpen = (status: string) =>
  (OPEN_TASK as readonly string[]).includes(status);

@Injectable()
export class PlanChangesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly rounds: PlanRoundsService,
    private readonly clock: ClockService,
  ) {}

  /** The lead supervisor suggests an order to the others. A senior officer decides it. */
  async change(
    actor: Actor,
    grievanceId: string,
    change: Change,
  ): Promise<void> {
    await assertCaseVisible(this.prisma, grievanceId, caseScope(actor));
    const { reason } = change;
    const decides = actor.role === 'SENIOR_OFFICER';
    if (decides && !reason)
      throw new BadRequestException('Give a short reason');
    await this.prisma.$transaction(async (tx) => {
      await lockCase(tx, grievanceId);
      const item = await tx.grievance.findUniqueOrThrow({
        where: { id: grievanceId },
        include: { plan: true },
      });
      if (!item.plan)
        throw new NotFoundException('Only one department works on this');
      if (isFinished(item.status)) {
        throw new ConflictException('This case is closed');
      }
      if (!decides && actor.departmentId !== item.departmentId) {
        throw new ForbiddenException('Another department leads this case');
      }
      await this.rounds.assertMayChange(tx, actor, grievanceId);
      if (item.plan.round !== change.round) {
        throw new ConflictException('The order has changed. Look at it again.');
      }
      await this.apply(tx, grievanceId, change.tasks);
      await recordAudit(tx, {
        actor,
        action: decides ? 'ORDER_DECIDED' : 'ORDER_SUGGESTED',
        entityType: 'Grievance',
        entityId: grievanceId,
        grievanceId,
        metadata: { tasks: change.tasks },
        now: this.clock.now(),
      });
      if (decides) await this.decide(tx, actor, grievanceId, reason!);
      else await this.rounds.open(tx, actor, grievanceId);
    });
  }

  /** The reason stays with the case, and the departments are told. */
  private async decide(
    tx: Tx,
    actor: Actor,
    grievanceId: string,
    reason: string,
  ) {
    const now = this.clock.now();
    const plan = await tx.workPlan.update({
      where: { grievanceId },
      data: {
        status: 'DECIDED',
        round: { increment: 1 },
        settledAt: now,
        decidedById: actor.userId,
        decisionReason: reason,
      },
    });
    await recordHistory(
      tx,
      await tx.grievance.findUniqueOrThrow({ where: { id: grievanceId } }),
      now,
      'ORDER_SETTLED',
      `A senior officer decided the order of work. ${reason}`,
    );
    const departmentIds = await openDepartments(tx, grievanceId);
    await notify(tx, await supervisorsOf(tx, departmentIds), {
      topic: 'plan.decided',
      key: `${grievanceId}:${plan.round}`,
      grievanceId,
    });
  }

  private async apply(tx: Tx, grievanceId: string, wanted: Change['tasks']) {
    const all = await tx.departmentTask.findMany({
      where: { grievanceId },
      select: {
        id: true,
        status: true,
        dependsOn: { select: { dependsOnId: true } },
      },
    });
    const open = new Map(
      all.filter(({ status }) => isOpen(status)).map((task) => [task.id, task]),
    );
    const complete =
      new Set(wanted.map(({ id }) => id)).size === open.size &&
      wanted.length === open.size &&
      wanted.every(({ id }) => open.has(id));
    if (!complete) {
      throw new ConflictException(
        'The tasks have changed. Look at them again.',
      );
    }
    if (wanted.some(({ dependsOn }) => dependsOn.some((id) => !open.has(id)))) {
      throw new BadRequestException('A task can only wait for an open task');
    }
    if (hasCycle(new Map(wanted.map((task) => [task.id, task.dependsOn])))) {
      throw new BadRequestException('Tasks cannot wait for each other');
    }
    for (const task of wanted) {
      const { status, dependsOn } = open.get(task.id)!;
      const before = dependsOn
        .map(({ dependsOnId }) => dependsOnId)
        .filter((id) => open.has(id));
      const after = [...new Set(task.dependsOn)];
      await tx.departmentTask.update({
        where: { id: task.id },
        data: { priority: task.priority },
      });
      if (before.toSorted().join() === after.toSorted().join()) continue;
      if (status !== 'PENDING') {
        throw new ConflictException('A task that has started cannot wait');
      }
      await tx.taskDependency.deleteMany({
        where: { taskId: task.id, dependsOnId: { in: before } },
      });
      await tx.taskDependency.createMany({
        data: after.map((dependsOnId) => ({
          grievanceId,
          taskId: task.id,
          dependsOnId,
        })),
      });
    }
    await alignPriorities(tx, grievanceId);
  }
}
