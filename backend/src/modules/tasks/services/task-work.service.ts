import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import type { Actor } from '../../auth/decorators/actor.js';
import { notify, recordHistory } from '../../case-core/case-events.js';
import { notifyCitizen } from '../../case-core/citizen-updates.js';
import { ClockService } from '../../clock/services/clock.service.js';
import { waitingOn } from '../domain/task-rules.js';
import { taskInclude } from '../mappers/task.mapper.js';
import { TaskChangesService } from './task-changes.service.js';
import { assertWorksOn } from './task-permissions.js';

@Injectable()
export class TaskWorkService {
  constructor(
    private readonly changes: TaskChangesService,
    private readonly clock: ClockService,
  ) {}

  start(actor: Actor, taskId: string) {
    return this.changes.run(actor, taskId, async (tx, task) => {
      assertWorksOn(actor, task);
      if (task.heldAt) {
        throw new ConflictException(
          'A senior officer must decide on this task',
        );
      }
      if (task.status !== 'PENDING') {
        throw new ConflictException('This task has already started');
      }
      const item = await tx.grievance.findUniqueOrThrow({
        where: { id: task.grievanceId },
      });
      if (item.status === 'HUMAN_REVIEW') {
        throw new ConflictException(
          'The lead department must review this first',
        );
      }
      const waiting = waitingOn(task);
      if (waiting.length > 0) {
        throw new ConflictException(
          `Wait for: ${waiting.map(({ title }) => title).join(', ')}`,
        );
      }
      // Starting a queued task claims it.
      const claimedBy =
        !task.assigneeId && actor.role === 'OFFICER' ? actor.userId : undefined;
      await tx.departmentTask.update({
        where: { id: taskId },
        data: {
          status: 'IN_PROGRESS',
          startedAt: this.clock.now(),
          assigneeId: claimedBy,
        },
      });
      if (task.primary && claimedBy) {
        await tx.grievance.update({
          where: { id: item.id },
          data: { assigneeId: claimedBy },
        });
      }
      if (item.status === 'ASSIGNED' || item.status === 'REOPENED') {
        const started = await tx.grievance.update({
          where: { id: item.id },
          data: { status: 'IN_PROGRESS' },
        });
        const entry = await recordHistory(
          tx,
          started,
          this.clock.now(),
          'Work started.',
        );
        await notifyCitizen(tx, item.id, 'case.started', entry.id);
      }
      await this.changes.audit(
        tx,
        actor,
        'TASK_STARTED',
        taskId,
        task.grievanceId,
      );
    });
  }

  assign(actor: Actor, taskId: string, officerId: string) {
    return this.changes.run(actor, taskId, async (tx, task) => {
      assertWorksOn(actor, task);
      if (task.status === 'COMPLETED' || task.status === 'CANCELLED') {
        throw new ConflictException('This task is finished');
      }
      const officer = await tx.user.findFirst({
        where: {
          id: officerId,
          role: 'OFFICER',
          departmentId: task.departmentId,
          disabledAt: null,
        },
      });
      if (!officer) {
        throw new BadRequestException(
          "Choose an active officer in this task's department",
        );
      }
      if (task.assigneeId === officerId) return;
      await tx.departmentTask.update({
        where: { id: taskId },
        data: { assigneeId: officerId },
      });
      const now = this.clock.now();
      if (task.primary) {
        const item = await tx.grievance.update({
          where: { id: task.grievanceId },
          data: { assigneeId: officerId },
        });
        await recordHistory(tx, item, now, 'Assigned to another officer.');
      }
      await notify(tx, [officerId], {
        topic: 'task.assigned',
        key: `assign:${taskId}:${now.toISOString()}`,
        grievanceId: task.grievanceId,
        variables: { taskId },
      });
      await this.changes.audit(
        tx,
        actor,
        'TASK_ASSIGNED',
        taskId,
        task.grievanceId,
        {
          officerId,
        },
      );
    });
  }

  addProgress(actor: Actor, taskId: string, note: string) {
    return this.changes.run(actor, taskId, async (tx, task) => {
      assertWorksOn(actor, task);
      if (task.status !== 'IN_PROGRESS') {
        throw new ConflictException('Start this task first');
      }
      await tx.departmentTask.update({
        where: { id: taskId },
        data: { progressVersion: { increment: 1 } },
      });
      await this.changes.audit(
        tx,
        actor,
        'TASK_PROGRESS',
        taskId,
        task.grievanceId,
        {
          note,
        },
      );
    });
  }

  complete(actor: Actor, taskId: string, note: string) {
    return this.changes.run(actor, taskId, async (tx, task) => {
      assertWorksOn(actor, task);
      if (task.status !== 'IN_PROGRESS') {
        throw new ConflictException('Start this task first');
      }
      await tx.departmentTask.update({
        where: { id: taskId },
        data: {
          status: 'COMPLETED',
          completedAt: this.clock.now(),
          completionNote: note,
          progressVersion: { increment: 1 },
        },
      });
      await tx.transferRequest.updateMany({
        where: { taskId, status: 'PENDING' },
        data: {
          status: 'REJECTED',
          reviewNote: 'The task was completed first',
          reviewedAt: this.clock.now(),
        },
      });
      await this.changes.audit(
        tx,
        actor,
        'TASK_COMPLETED',
        taskId,
        task.grievanceId,
      );

      const dependents = await tx.departmentTask.findMany({
        where: {
          status: 'PENDING',
          assigneeId: { not: null },
          dependsOn: { some: { dependsOnId: taskId } },
        },
        include: taskInclude,
      });
      for (const ready of dependents.filter((d) => !waitingOn(d).length)) {
        await notify(tx, [ready.assigneeId!], {
          topic: 'task.ready',
          key: `ready:${ready.id}:${taskId}`,
          grievanceId: task.grievanceId,
          variables: { taskId: ready.id },
        });
      }
    });
  }
}
