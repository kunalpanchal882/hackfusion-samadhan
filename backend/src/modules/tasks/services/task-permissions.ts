import { ConflictException, ForbiddenException } from '@nestjs/common';
import type { Actor } from '../../auth/decorators/actor.js';
import type { TaskRecord } from '../mappers/task.mapper.js';

export function assertWorksOn(actor: Actor, task: TaskRecord) {
  if (actor.role === 'SENIOR_OFFICER') return;
  if (actor.departmentId !== task.departmentId) {
    throw new ForbiddenException('This task belongs to another department');
  }
  if (
    actor.role === 'OFFICER' &&
    task.assigneeId &&
    task.assigneeId !== actor.userId
  ) {
    throw new ForbiddenException('This task is assigned to someone else');
  }
}

export function assertCanMove(task: TaskRecord) {
  if (task.heldAt) {
    throw new ConflictException('Transfers are stopped for this task');
  }
  if (task.status !== 'PENDING' && task.status !== 'IN_PROGRESS') {
    throw new ConflictException('A finished task cannot move');
  }
}

/** The department that leads the case decides how it is split and in what order. */
export function assertLeads(actor: Actor, leadDepartmentId: string | null) {
  if (
    actor.role !== 'SENIOR_OFFICER' &&
    actor.departmentId !== leadDepartmentId
  ) {
    throw new ForbiddenException('Another department leads this case');
  }
}
