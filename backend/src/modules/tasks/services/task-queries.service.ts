import type {
  CaseTasks,
  DepartmentTask,
  listTasksSchema,
  Page,
} from '@hackfusion/shared';
import { Injectable } from '@nestjs/common';
import type { z } from 'zod';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Actor } from '../../auth/decorators/actor.js';
import {
  assertCaseVisible,
  caseScope,
  requireDepartment,
  wordsScope,
} from '../../case-core/case-access.js';
import { OPEN_TASK } from '../../case-core/case-status.js';
import { ClockService } from '../../clock/services/clock.service.js';
import { isSettled } from '../domain/task-rules.js';
import {
  taskInclude,
  toTaskView,
  withoutWords,
} from '../mappers/task.mapper.js';

@Injectable()
export class TaskQueriesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: ClockService,
  ) {}

  async listForCase(actor: Actor, grievanceId: string): Promise<CaseTasks> {
    await assertCaseVisible(this.prisma, grievanceId, caseScope(actor));
    const tasks = await this.prisma.departmentTask.findMany({
      where: { grievanceId },
      include: taskInclude,
      orderBy: [{ primary: 'desc' }, { createdAt: 'asc' }, { id: 'asc' }],
    });
    const views = tasks.map((task) =>
      toTaskView(task, actor, this.clock.now()),
    );
    const readable = await this.prisma.grievance.count({
      where: { AND: [{ id: grievanceId }, wordsScope(actor)] },
    });
    return {
      tasks: readable ? views : withoutWords(views),
      allRequiredComplete: tasks.every(isSettled),
    };
  }

  /** Officers and supervisors see their department. Senior officers see every department. */
  async list(
    actor: Actor,
    { status, cursor, limit }: z.output<typeof listTasksSchema>,
  ): Promise<Page<DepartmentTask>> {
    const tasks = await this.prisma.departmentTask.findMany({
      where: {
        status: status ?? { in: [...OPEN_TASK] },
        ...(actor.role !== 'SENIOR_OFFICER' && {
          departmentId: requireDepartment(actor),
        }),
        // Officers see their own work and the shared queue, not a colleague's.
        ...(actor.role === 'OFFICER' && {
          OR: [{ assigneeId: actor.userId }, { assigneeId: null }],
        }),
      },
      include: taskInclude,
      orderBy: [{ dueAt: 'asc' }, { id: 'asc' }],
      take: limit + 1,
      ...(cursor && { cursor: { id: cursor }, skip: 1 }),
    });
    const items = tasks.slice(0, limit);
    return {
      items: items.map((task) => toTaskView(task, actor, this.clock.now())),
      nextCursor: tasks.length > limit ? items[items.length - 1].id : null,
    };
  }
}
