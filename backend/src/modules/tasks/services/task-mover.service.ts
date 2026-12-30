import { Injectable } from '@nestjs/common';
import type { Prisma } from '../../../generated/prisma/client.js';
import { pickDutyOfficer, pickSupervisor } from '../../case-core/assignment.js';
import {
  notify,
  queueWorkOrder,
  recordHistory,
} from '../../case-core/case-events.js';
import { notifyCitizen } from '../../case-core/citizen-updates.js';
import { recordDepartment } from '../../case-core/department-updates.js';
import { ClockService } from '../../clock/services/clock.service.js';
import type { TaskRecord } from '../mappers/task.mapper.js';

type Tx = Prisma.TransactionClient;

@Injectable()
export class TaskMoverService {
  constructor(private readonly clock: ClockService) {}

  /** The deadline stays the same: moving work never buys more time. */
  async move(
    tx: Tx,
    task: TaskRecord,
    departmentId: string,
    transferId: string,
  ) {
    const assigneeId = await pickDutyOfficer(tx, departmentId);
    await tx.departmentTask.update({
      where: { id: task.id },
      data: { departmentId, assigneeId, status: 'PENDING', startedAt: null },
    });
    if (task.primary) {
      const { escalationLevel } = await tx.grievance.findUniqueOrThrow({
        where: { id: task.grievanceId },
        select: { escalationLevel: true },
      });
      const item = await tx.grievance.update({
        where: { id: task.grievanceId },
        data: {
          departmentId,
          assigneeId,
          // The supervisor level belongs to whichever department now leads the case.
          ...(escalationLevel === 'SUPERVISOR' && {
            escalationOwnerId: await pickSupervisor(tx, departmentId),
          }),
        },
      });
      const entry = await recordHistory(
        tx,
        item,
        this.clock.now(),
        'MOVED',
        `Lead task moved from ${task.departmentId} to ${departmentId}.`,
      );
      await notifyCitizen(tx, item.id, 'case.moved', entry.id);
    } else {
      await recordDepartment(
        tx,
        task.grievanceId,
        departmentId,
        'DEPARTMENT_ADDED',
        this.clock.now(),
      );
    }
    await queueWorkOrder(tx, {
      key: `transfer:${transferId}`,
      kind: 'TRANSFER',
      grievanceId: task.grievanceId,
      taskId: task.id,
      departmentId,
      dueAt: task.dueAt,
    });
    if (assigneeId) {
      await notify(tx, [assigneeId], {
        topic: 'task.assigned',
        key: `transfer:${transferId}`,
        grievanceId: task.grievanceId,
        variables: { taskId: task.id },
      });
    }
  }
}
