import type { decideLoopSchema } from '@hackfusion/shared';
import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import type { z } from 'zod';
import type { Prisma } from '../../../generated/prisma/client.js';
import type { Actor } from '../../auth/decorators/actor.js';
import { activeStaff, pickSeniorOfficer } from '../../case-core/assignment.js';
import { notify } from '../../case-core/case-events.js';
import { ClockService } from '../../clock/services/clock.service.js';
import type { TaskRecord } from '../mappers/task.mapper.js';
import { TaskChangesService } from './task-changes.service.js';
import { TaskMoverService } from './task-mover.service.js';

type Tx = Prisma.TransactionClient;

@Injectable()
export class HandoffLoopsService {
  constructor(
    private readonly changes: TaskChangesService,
    private readonly mover: TaskMoverService,
    private readonly clock: ClockService,
  ) {}

  /** Holds the task and makes a senior officer responsible for it. */
  async stop(tx: Tx, actor: Actor, task: TaskRecord, transferId: string) {
    const now = this.clock.now();
    const holderId = await pickSeniorOfficer(tx);
    await tx.departmentTask.update({
      where: { id: task.id },
      data: { heldAt: now, holderId },
    });
    // Skips the insert when an open loop alert already exists for this ticket.
    await tx.escalationAlert.createMany({
      skipDuplicates: true,
      data: {
        grievanceId: task.grievanceId,
        departmentId: task.departmentId,
        kind: 'HANDOFF_LOOP',
        reason: 'Departments returned the same task without progress',
        raisedAt: now,
      },
    });
    if (holderId) {
      await notify(tx, [holderId], {
        topic: 'transfer.loop',
        key: transferId,
        grievanceId: task.grievanceId,
        variables: { taskId: task.id },
      });
    } else {
      // Nobody can take responsibility yet, so make sure a person notices.
      await tx.grievance.update({
        where: { id: task.grievanceId },
        data: {
          attentionFlaggedAt: now,
          attentionReason:
            'A transfer loop stopped, but no senior officer exists',
        },
      });
      const admins = await activeStaff(tx, 'ADMIN');
      await notify(
        tx,
        admins.map(({ id }) => id),
        {
          topic: 'senior-officer.missing',
          key: transferId,
          grievanceId: task.grievanceId,
        },
      );
    }
    await this.changes.audit(
      tx,
      actor,
      'TRANSFER_LOOP_STOPPED',
      task.id,
      task.grievanceId,
      {
        transferId,
        holderId,
      },
    );
  }

  /** The senior officer ends a stopped loop by naming the department that must do the work. */
  decide(
    actor: Actor,
    taskId: string,
    { departmentId, reason }: z.output<typeof decideLoopSchema>,
  ) {
    return this.changes.run(actor, taskId, async (tx, task) => {
      if (!task.heldAt) {
        throw new ConflictException('This task is not stopped');
      }
      if (!(await tx.department.findUnique({ where: { id: departmentId } }))) {
        throw new BadRequestException('The department does not exist');
      }
      await tx.departmentTask.update({
        where: { id: taskId },
        // The decision counts as progress, so the department can start with a clean record.
        data: {
          heldAt: null,
          holderId: null,
          progressVersion: { increment: 1 },
        },
      });
      if (departmentId !== task.departmentId) {
        const transfer = await tx.transferRequest.create({
          data: {
            grievanceId: task.grievanceId,
            taskId,
            fromDepartmentId: task.departmentId,
            toDepartmentId: departmentId,
            requestedById: actor.userId,
            reviewedById: actor.userId,
            reviewedAt: this.clock.now(),
            reason,
            // The old value, so this move does not count against the new department.
            progressVersion: task.progressVersion,
            status: 'APPROVED',
          },
        });
        await this.mover.move(tx, task, departmentId, transfer.id);
      }
      const stillHeld = await tx.departmentTask.count({
        where: { grievanceId: task.grievanceId, heldAt: { not: null } },
      });
      if (stillHeld === 0) {
        await tx.escalationAlert.updateMany({
          where: {
            grievanceId: task.grievanceId,
            kind: 'HANDOFF_LOOP',
            resolvedAt: null,
          },
          data: {
            resolvedAt: this.clock.now(),
            acknowledgedAt: this.clock.now(),
            acknowledgedById: actor.userId,
          },
        });
      }
      await this.changes.audit(
        tx,
        actor,
        'LOOP_DECIDED',
        taskId,
        task.grievanceId,
        {
          departmentId,
          reason,
        },
      );
    });
  }
}
