import type { DepartmentTask } from '@hackfusion/shared';
import type { Prisma } from '../../../generated/prisma/client.js';
import type { Actor } from '../../auth/decorators/actor.js';
import { groupInclude, toGroup } from '../../case-core/case-group.js';
import { excerptOf } from '../../case-core/excerpt.js';
import { dueState } from '../../case-core/due-state.js';
import { waitingOn } from '../domain/task-rules.js';

const person = { select: { id: true, name: true, role: true } } as const;

export const taskInclude = {
  grievance: {
    select: {
      reference: true,
      description: true,
      sensitive: true,
      identityHiding: true,
      taluka: true,
      locality: true,
      priority: true,
      source: true,
      submittedAt: true,
      incident: groupInclude,
    },
  },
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

/** Titles and handover reasons are written by people. The department says enough without them. */
export function withoutWords(tasks: DepartmentTask[]): DepartmentTask[] {
  const names = new Map(
    tasks.map(({ id, department }) => [id, department.name]),
  );
  return tasks.map((task) => ({
    ...task,
    title: task.department.name,
    waitingOn: task.waitingOn.map(({ id }) => ({
      id,
      title: names.get(id) ?? '',
    })),
    transfers: [],
  }));
}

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
    case: {
      excerpt: excerptOf(task.grievance),
      taluka: task.grievance.taluka,
      locality: task.grievance.locality,
      priority: task.grievance.priority,
      source: task.grievance.source,
      submittedAt: task.grievance.submittedAt?.toISOString() ?? null,
      group: staff ? toGroup(task.grievance.incident) : null,
    },
    title: task.title,
    categoryId: task.categoryId,
    department: task.department,
    primary: task.primary,
    required: task.required,
    priority: staff ? task.priority : null,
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
