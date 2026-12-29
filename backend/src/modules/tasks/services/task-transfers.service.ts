import type {
  requestTransferSchema,
  reviewTransferSchema,
} from '@hackfusion/shared';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { z } from 'zod';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Actor } from '../../auth/decorators/actor.js';
import { activeStaff } from '../../case-core/assignment.js';
import { notify } from '../../case-core/case-events.js';
import { ClockService } from '../../clock/services/clock.service.js';
import { isHandoffLoop } from '../domain/task-graph.js';
import { HandoffLoopsService } from './handoff-loops.service.js';
import { TaskChangesService } from './task-changes.service.js';
import { TaskMoverService } from './task-mover.service.js';
import { assertCanMove, assertWorksOn } from './task-permissions.js';

@Injectable()
export class TaskTransfersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly changes: TaskChangesService,
    private readonly mover: TaskMoverService,
    private readonly loops: HandoffLoopsService,
    private readonly clock: ClockService,
  ) {}

  /** Stops the task instead when the request would close a hand-off loop. */
  request(
    actor: Actor,
    taskId: string,
    { toDepartmentId, reason }: z.output<typeof requestTransferSchema>,
  ) {
    return this.changes.run(actor, taskId, async (tx, task) => {
      assertWorksOn(actor, task);
      assertCanMove(task);
      if (toDepartmentId === task.departmentId) {
        throw new BadRequestException('The task is already there');
      }
      if (task.transfers.some((transfer) => transfer.status === 'PENDING')) {
        throw new ConflictException(
          'A transfer is already waiting for approval',
        );
      }
      if (
        !(await tx.department.findUnique({ where: { id: toDepartmentId } }))
      ) {
        throw new BadRequestException('The department does not exist');
      }

      const loop = isHandoffLoop(
        toDepartmentId,
        task.progressVersion,
        task.transfers.filter((transfer) => transfer.status === 'APPROVED'),
      );
      const request = await tx.transferRequest.create({
        data: {
          grievanceId: task.grievanceId,
          taskId,
          fromDepartmentId: task.departmentId,
          toDepartmentId,
          requestedById: actor.userId,
          reason,
          progressVersion: task.progressVersion,
          status: loop ? 'STOPPED_LOOP' : 'PENDING',
        },
      });
      if (loop) {
        await this.loops.stop(tx, actor, task, request.id);
        return;
      }
      const supervisors = await activeStaff(
        tx,
        'SUPERVISOR',
        task.departmentId,
      );
      await notify(
        tx,
        supervisors.map(({ id }) => id),
        {
          topic: 'transfer.requested',
          key: request.id,
          grievanceId: task.grievanceId,
          variables: { taskId, transferId: request.id },
        },
      );
      await this.changes.audit(
        tx,
        actor,
        'TRANSFER_REQUESTED',
        taskId,
        task.grievanceId,
        {
          toDepartmentId,
        },
      );
    });
  }

  async review(
    actor: Actor,
    transferId: string,
    { approve, note }: z.output<typeof reviewTransferSchema>,
  ) {
    const found = await this.prisma.transferRequest.findUnique({
      where: { id: transferId },
      select: { taskId: true },
    });
    if (!found) throw new NotFoundException('Transfer not found');
    return this.changes.run(actor, found.taskId, async (tx, task) => {
      const request = task.transfers.find(({ id }) => id === transferId)!;
      if (
        actor.role !== 'SENIOR_OFFICER' &&
        actor.departmentId !== request.fromDepartmentId
      ) {
        throw new ForbiddenException(
          "Only the sending department's supervisor can decide",
        );
      }
      if (request.status !== 'PENDING') {
        throw new ConflictException('This transfer was already decided');
      }
      await tx.transferRequest.update({
        where: { id: transferId },
        data: {
          status: approve ? 'APPROVED' : 'REJECTED',
          reviewedById: actor.userId,
          reviewNote: note,
          reviewedAt: this.clock.now(),
        },
      });
      if (approve) {
        assertCanMove(task);
        await this.mover.move(tx, task, request.toDepartmentId, transferId);
      }
      await notify(tx, [request.requestedById], {
        topic: 'transfer.decided',
        key: transferId,
        grievanceId: task.grievanceId,
        variables: { taskId: task.id, approved: approve },
      });
      await this.changes.audit(
        tx,
        actor,
        approve ? 'TRANSFER_APPROVED' : 'TRANSFER_REJECTED',
        task.id,
        task.grievanceId,
        { transferId },
      );
    });
  }
}
