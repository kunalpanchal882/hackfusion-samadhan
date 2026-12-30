import type { EscalatedCase, SeniorOfficerOverview } from '@hackfusion/shared';
import { Injectable } from '@nestjs/common';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PLAN_DISPUTE_REASON } from '../../../constants/plans.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Actor } from '../../auth/decorators/actor.js';
import { excerptOf } from '../../case-core/excerpt.js';
import { FINISHED_CASE, OPEN_TASK } from '../../case-core/case-status.js';
import { ClockService } from '../../clock/services/clock.service.js';
import { taskInclude, toTaskView } from '../mappers/task.mapper.js';

/** The text is only for `excerptOf`, which leaves out protected cases. */
const caseSelect = {
  id: true,
  reference: true,
  categoryId: true,
  departmentId: true,
  submittedAt: true,
  dueAt: true,
  escalationDueAt: true,
  attentionReason: true,
  taluka: true,
  locality: true,
  priority: true,
  description: true,
  sensitive: true,
  identityHiding: true,
} satisfies Prisma.GrievanceSelect;

@Injectable()
export class SeniorOverviewService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: ClockService,
  ) {}

  async get(actor: Actor): Promise<SeniorOfficerOverview> {
    const now = this.clock.now();
    const [stopped, escalatedCases, needsIntervention, disputed, departments] =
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
          now,
        ),
        this.openCases(
          { attentionFlaggedAt: { not: null } },
          { attentionFlaggedAt: 'asc' },
          now,
        ),
        this.openCases(
          { plan: { status: 'DISPUTED' } },
          { plan: { endsAt: 'asc' } },
          now,
        ),
        this.workload(now),
      ]);
    return {
      stoppedTransfers: stopped.map((task) => toTaskView(task, actor, now)),
      escalatedCases,
      needsIntervention,
      disputedPlans: disputed.map((item) => ({
        ...item,
        attentionReason: PLAN_DISPUTE_REASON,
      })),
      departments,
    };
  }

  /** Leaves out unsent drafts, which stay private. Staff only get an alert about those. */
  private async openCases(
    where: Prisma.GrievanceWhereInput,
    orderBy: Prisma.GrievanceOrderByWithRelationInput,
    now: Date,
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
      id: item.id,
      reference: item.reference,
      categoryId: item.categoryId,
      departmentId: item.departmentId,
      attentionReason: item.attentionReason,
      excerpt: excerptOf(item),
      taluka: item.taluka,
      locality: item.locality,
      priority: item.priority,
      overdue: isPast(item.escalationDueAt ?? item.dueAt, now),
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

const isPast = (dueAt: Date | null, now: Date) => dueAt !== null && dueAt < now;
