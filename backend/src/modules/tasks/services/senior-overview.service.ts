import type { EscalatedCase, SeniorOfficerOverview } from '@hackfusion/shared';
import { Injectable } from '@nestjs/common';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Actor } from '../../auth/decorators/actor.js';
import { FINISHED_CASE, OPEN_TASK } from '../../case-core/case-status.js';
import { ClockService } from '../../clock/services/clock.service.js';
import { taskInclude, toTaskView } from '../mappers/task.mapper.js';

/** Contains no complaint text, so it is safe for protected cases too. */
const caseSelect = {
  id: true,
  reference: true,
  categoryId: true,
  departmentId: true,
  submittedAt: true,
  dueAt: true,
  escalationDueAt: true,
  attentionReason: true,
} satisfies Prisma.GrievanceSelect;

@Injectable()
export class SeniorOverviewService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: ClockService,
  ) {}

  async get(actor: Actor): Promise<SeniorOfficerOverview> {
    const now = this.clock.now();
    const [stopped, escalatedCases, needsIntervention, departments] =
      await Promise.all([
        this.prisma.departmentTask.findMany({
          where: { heldAt: { not: null } },
          include: taskInclude,
          orderBy: { heldAt: 'asc' },
          take: 100,
        }),
        this.openCases(
          { escalationLevel: 'SENIOR_OFFICER' },
          { escalationDueAt: 'asc' },
        ),
        this.openCases(
          { attentionFlaggedAt: { not: null } },
          { attentionFlaggedAt: 'asc' },
        ),
        this.workload(now),
      ]);
    return {
      stoppedTransfers: stopped.map((task) => toTaskView(task, actor, now)),
      escalatedCases,
      needsIntervention,
      departments,
    };
  }

  /** Leaves out unsent drafts, which stay private. Staff only get an alert about those. */
  private async openCases(
    where: Prisma.GrievanceWhereInput,
    orderBy: Prisma.GrievanceOrderByWithRelationInput,
  ): Promise<EscalatedCase[]> {
    const items = await this.prisma.grievance.findMany({
      where: {
        ...where,
        submittedAt: { not: null },
        status: { notIn: [...FINISHED_CASE] },
      },
      select: caseSelect,
      orderBy,
      take: 100,
    });
    return items.map((item) => ({
      ...item,
      submittedAt: item.submittedAt?.toISOString() ?? null,
      dueAt: item.dueAt?.toISOString() ?? null,
      escalationDueAt: item.escalationDueAt?.toISOString() ?? null,
    }));
  }

  private async workload(
    now: Date,
  ): Promise<SeniorOfficerOverview['departments']> {
    const count = async (where: Prisma.DepartmentTaskWhereInput) => {
      const groups = await this.prisma.departmentTask.groupBy({
        by: ['departmentId'],
        where: { status: { in: [...OPEN_TASK] }, ...where },
        _count: true,
      });
      return new Map(groups.map((g) => [g.departmentId, g._count]));
    };
    const [departments, open, overdue] = await Promise.all([
      this.prisma.department.findMany({
        select: { id: true, name: true },
        orderBy: { id: 'asc' },
      }),
      count({}),
      count({ dueAt: { lt: now } }),
    ]);
    return departments.map((department) => ({
      ...department,
      openTasks: open.get(department.id) ?? 0,
      overdueTasks: overdue.get(department.id) ?? 0,
    }));
  }
}
