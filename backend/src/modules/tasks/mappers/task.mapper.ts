import type { DepartmentTask } from '@hackfusion/shared';
import type { Prisma } from '../../../generated/prisma/client.js';
import type { Actor } from '../../auth/decorators/actor.js';
import { dueState } from '../../case-core/due-state.js';
import { waitingOn } from '../domain/task-rules.js';

const person = { select: { id: true, name: true, role: true } } as const;

export const taskInclude = {
  grievance: { select: { reference: true } },
  department: { select: { id: true, name: true } },
  assignee: person,
  holder: person,
  dependsOn: {
    select: { dependsOn: { select: { id: true, title: true, status: true } } },
  },
  transfers: { orderBy: { createdAt: 'asc' } },
} satisfies Prisma.DepartmentTaskInclude;

export type TaskRecord = Prisma.DepartmentTaskGetPayload<{
  include: typeof taskInclude;
}>;

export function toTaskView(
  task: TaskRecord,
  actor: Actor,
  now: Date,
): DepartmentTask {
  const waiting = waitingOn(task);
  const staff = actor.role !== 'CITIZEN';
  const open = task.status === 'PENDING' || task.status === 'IN_PROGRESS';
  return {
    id: task.id,
    grievanceId: task.grievanceId,
    reference: task.grievance.reference,
    title: task.title,
    categoryId: task.categoryId,
    department: task.department,
    primary: task.primary,
    required: task.required,
    status: task.status,
    dueAt: task.dueAt.toISOString(),
    ...dueState(open ? task.dueAt : null, now),
    canStart: task.status === 'PENDING' && !task.heldAt && !waiting.length,
    waitingOn: waiting,
    loopStopped: task.heldAt !== null,
    responsible: staff ? (task.holder ?? task.assignee) : null,
    transfers: staff
      ? task.transfers.map((transfer) => ({
          id: transfer.id,
          fromDepartmentId: transfer.fromDepartmentId,
          toDepartmentId: transfer.toDepartmentId,
          reason: transfer.reason,
          status: transfer.status,
          createdAt: transfer.createdAt.toISOString(),
        }))
      : [],
  };
}
