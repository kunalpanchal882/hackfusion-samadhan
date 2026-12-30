import type {
  CaseTasks,
  DepartmentTask,
  listTasksSchema,
  Page,
} from '@hackfusion/shared';
import { Injectable } from '@nestjs/common';
import type { z } from 'zod';
import { VERY_URGENT } from '../../../constants/cases.js';
import type { Prisma } from '../../../generated/prisma/client.js';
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
  type TaskRecord,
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
    const where = {
      status: status ?? { in: [...OPEN_TASK] },
      ...(actor.role !== 'SENIOR_OFFICER' && {
        departmentId: requireDepartment(actor),
      }),
      // Officers see their own work and the shared queue, not a colleague's.
      ...(actor.role === 'OFFICER' && {
        OR: [{ assigneeId: actor.userId }, { assigneeId: null }],
      }),
    } satisfies Prisma.DepartmentTaskWhereInput;
    const tasks = await this.byUrgency(where, cursor, limit + 1);
    const items = tasks.slice(0, limit);
    return {
      items: items.map((task) => toTaskView(task, actor, this.clock.now())),
      nextCursor: tasks.length > limit ? items[items.length - 1].id : null,
    };
  }

  /** Very urgent tasks come first, whatever their date. The rest follows by deadline. */
  private async byUrgency(
    where: Prisma.DepartmentTaskWhereInput,
    cursor: string | undefined,
    take: number,
  ): Promise<TaskRecord[]> {
    const last = cursor
      ? await this.prisma.departmentTask.findUnique({
          where: { id: cursor },
          select: { priority: true },
        })
      : null;
    const read = (veryUrgent: boolean, count: number) =>
      this.prisma.departmentTask.findMany({
        where: {
          AND: [
            where,
            { priority: veryUrgent ? VERY_URGENT : { not: VERY_URGENT } },
          ],
        },
        include: taskInclude,
        orderBy: [{ dueAt: 'asc' }, { id: 'asc' }],
        take: count,
        ...(last &&
          (last.priority === VERY_URGENT) === veryUrgent && {
            cursor: { id: cursor },
            skip: 1,
          }),
      });
    const urgent =
      last && last.priority !== VERY_URGENT ? [] : await read(true, take);
    const left = take - urgent.length;
    return left > 0 ? [...urgent, ...(await read(false, left))] : urgent;
  }
}
