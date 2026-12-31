import type { GroupFinished, StaysOpenReason } from '@hackfusion/shared';
import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Grievance } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Actor } from '../../auth/decorators/actor.js';
import { caseScope } from '../../case-core/case-access.js';
import { FINISHED_CASE, OPEN_TASK } from '../../case-core/case-status.js';
import { ResolutionsService } from '../../cases/services/resolutions.service.js';
import { waitingOn } from '../../tasks/domain/task-rules.js';
import { TaskWorkService } from '../../tasks/services/task-work.service.js';
import { blockerOf } from '../domain/group-rules.js';

/**
 * Reports one fix for every linked case. Each case takes the same steps as on its own, with the
 * same checks, history and messages, and its citizen still confirms or disputes it alone.
 */
@Injectable()
export class GroupFinishService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly work: TaskWorkService,
    private readonly resolutions: ResolutionsService,
  ) {}

  async finish(
    actor: Actor,
    incidentId: string,
    description: string,
  ): Promise<GroupFinished> {
    const group = await this.prisma.incident.findFirst({
      where: { id: incidentId, grievances: { some: caseScope(actor) } },
      include: {
        grievances: {
          where: { status: { notIn: [...FINISHED_CASE] } },
          orderBy: { submittedAt: 'asc' },
        },
      },
    });
    if (!group) throw new NotFoundException('Incident not found');
    if (group.grievances.every((item) => blockerOf(actor, item))) {
      throw new ConflictException('You have no open case in this group');
    }
    const result: GroupFinished = { finished: [], open: [] };
    // One after the other: a case that must stay open does not undo the ones before it.
    for (const item of group.grievances) {
      const { id, reference } = item;
      const reason =
        blockerOf(actor, item) ??
        (await this.finishOne(actor, item, description));
      if (reason) result.open.push({ id, reference, reason });
      else result.finished.push({ id, reference });
    }
    return result;
  }

  private async finishOne(
    actor: Actor,
    item: Grievance,
    description: string,
  ): Promise<StaysOpenReason | null> {
    try {
      await this.finishTasks(actor, item, description);
      await this.resolutions.resolve(actor, item.id, description);
      return null;
    } catch (error) {
      // The case is theirs, but a colleague has one of its tasks.
      if (error instanceof ForbiddenException) return 'NOT_YOURS';
      if (!(error instanceof ConflictException)) throw error;
      const now = await this.prisma.grievance.findUniqueOrThrow({
        where: { id: item.id },
        select: {
          status: true,
          tasks: { where: { required: true, status: { in: [...OPEN_TASK] } } },
        },
      });
      // A colleague reported the fix a moment earlier.
      if (now.status === 'RESOLVED') return null;
      return now.tasks.length > 0 ? 'TASKS' : 'PHOTOS';
    }
  }

  /** Only the lead department's own part. Other departments finish theirs. */
  private async finishTasks(actor: Actor, item: Grievance, note: string) {
    const nextTask = async () => {
      const tasks = await this.prisma.departmentTask.findMany({
        where: {
          grievanceId: item.id,
          departmentId: item.departmentId!,
          required: true,
          status: { in: [...OPEN_TASK] },
        },
        include: {
          dependsOn: {
            select: {
              dependsOn: { select: { id: true, title: true, status: true } },
            },
          },
        },
      });
      return tasks.find((task) => waitingOn(task).length === 0);
    };
    // A finished task can free the next one.
    for (let task = await nextTask(); task; task = await nextTask()) {
      if (task.status === 'PENDING') await this.work.start(actor, task.id);
      await this.work.complete(actor, task.id, note);
    }
  }
}
