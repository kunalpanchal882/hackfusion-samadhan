import type { DepartmentTask } from '@hackfusion/shared';
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Actor } from '../../auth/decorators/actor.js';
import { assertCaseVisible, caseScope } from '../../case-core/case-access.js';
import { recordAudit } from '../../case-core/case-events.js';
import { lockCase } from '../../case-core/case-lock.js';
import { isFinished } from '../../case-core/case-status.js';
import { ClockService } from '../../clock/services/clock.service.js';
import { PolicyService } from '../../policy/services/policy.service.js';
import {
  taskInclude,
  type TaskRecord,
  toTaskView,
} from '../mappers/task.mapper.js';

type Tx = Prisma.TransactionClient;

/** The one way to change a task: check access, lock, reload, apply, return the new view. */
@Injectable()
export class TaskChangesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly policy: PolicyService,
    private readonly clock: ClockService,
  ) {}

  /** Locks the ticket, reloads the task, applies the change and returns the new view. */
  async run(
    actor: Actor,
    taskId: string,
    apply: (tx: Tx, task: TaskRecord) => Promise<void>,
  ): Promise<DepartmentTask> {
    const found = await this.prisma.departmentTask.findUnique({
      where: { id: taskId },
      select: { grievanceId: true },
    });
    if (!found) throw new NotFoundException('Task not found');
    await assertCaseVisible(this.prisma, found.grievanceId, caseScope(actor));
    return this.prisma.$transaction(async (tx) => {
      // Same order as an activation: policy lock first, then the ticket.
      await this.policy.activeRules(tx);
      await lockCase(tx, found.grievanceId);
      const load = () =>
        tx.departmentTask.findUniqueOrThrow({
          where: { id: taskId },
          include: taskInclude,
        });
      const { status } = await tx.grievance.findUniqueOrThrow({
        where: { id: found.grievanceId },
        select: { status: true },
      });
      if (isFinished(status))
        throw new ConflictException('This case is closed');
      await apply(tx, await load());
      return toTaskView(await load(), actor, this.clock.now());
    });
  }

  audit(
    tx: Tx,
    actor: Actor,
    action: string,
    entityId: string,
    grievanceId: string,
    metadata: Prisma.InputJsonObject = {},
  ) {
    return recordAudit(tx, {
      actor,
      action,
      entityType: action === 'CASE_SPLIT' ? 'Grievance' : 'DepartmentTask',
      entityId,
      grievanceId,
      metadata,
      now: this.clock.now(),
    });
  }
}
