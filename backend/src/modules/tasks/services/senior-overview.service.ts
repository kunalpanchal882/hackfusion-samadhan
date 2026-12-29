import type { EscalatedCase, SeniorOfficerOverview } from '@hackfusion/shared';
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Actor } from '../../auth/decorators/actor.js';
import { FINISHED_CASE, OPEN_TASK } from '../../case-core/case-status.js';
import { ClockService } from '../../clock/services/clock.service.js';
import { taskInclude, toTaskView } from '../mappers/task.mapper.js';

@Injectable()
export class SeniorOverviewService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: ClockService,
  ) {}

  async get(actor: Actor): Promise<SeniorOfficerOverview> {
    const now = this.clock.now();
    const open = { in: [...OPEN_TASK] };
    const caseSelect = {
      id: true,
      reference: true,
      categoryId: true,
      departmentId: true,
      submittedAt: true,
      dueAt: true,
      escalationDueAt: true,
      attentionReason: true,
    } as const;
    const unfinished = { status: { notIn: [...FINISHED_CASE] } };
    const [
      stopped,
      escalated,
      flagged,
      departments,
      openCounts,
      overdueCounts,
    ] = await Promise.all([
      this.prisma.departmentTask.findMany({
        where: { heldAt: { not: null } },
        include: taskInclude,
        orderBy: { heldAt: 'asc' },
        take: 100,
      }),
      this.prisma.grievance.findMany({
        where: { ...unfinished, escalationLevel: 'SENIOR_OFFICER' },
        select: caseSelect,
        orderBy: { escalationDueAt: 'asc' },
        take: 100,
      }),
      this.prisma.grievance.findMany({
        where: { ...unfinished, attentionFlaggedAt: { not: null } },
        select: caseSelect,
        orderBy: { attentionFlaggedAt: 'asc' },
        take: 100,
      }),
      this.prisma.department.findMany({
        select: { id: true, name: true },
        orderBy: { id: 'asc' },
      }),
      this.prisma.departmentTask.groupBy({
        by: ['departmentId'],
        where: { status: open },
        _count: true,
      }),
      this.prisma.departmentTask.groupBy({
        by: ['departmentId'],
        where: { status: open, dueAt: { lt: now } },
        _count: true,
      }),
    ]);
    const openBy = new Map(openCounts.map((c) => [c.departmentId, c._count]));
    const lateBy = new Map(
      overdueCounts.map((c) => [c.departmentId, c._count]),
    );
    const toCase = (item: (typeof escalated)[number]): EscalatedCase => ({
      ...item,
      submittedAt: item.submittedAt?.toISOString() ?? null,
      dueAt: item.dueAt?.toISOString() ?? null,
      escalationDueAt: item.escalationDueAt?.toISOString() ?? null,
    });
    return {
      stoppedTransfers: stopped.map((task) =>
        toTaskView(task, actor, this.clock.now()),
      ),
      escalatedCases: escalated.map(toCase),
      needsIntervention: flagged.map(toCase),
      departments: departments.map((department) => ({
        ...department,
        openTasks: openBy.get(department.id) ?? 0,
        overdueTasks: lateBy.get(department.id) ?? 0,
      })),
    };
  }
}
