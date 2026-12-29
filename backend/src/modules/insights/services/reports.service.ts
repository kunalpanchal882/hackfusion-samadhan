import type {
  OfficerWorkload,
  PerformanceReport,
  ReportRange,
} from '@hackfusion/shared';
import { Injectable } from '@nestjs/common';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Actor } from '../../auth/decorators/actor.js';
import { requireDepartment } from '../../case-core/case-access.js';
import { OPEN_TASK } from '../../case-core/case-status.js';
import { ClockService } from '../../clock/services/clock.service.js';
import { dayRange } from '../domain/date-range.js';
import { measure } from '../domain/performance.js';

const DAY_MS = 86_400_000;
const select = {
  status: true,
  submittedAt: true,
  dueAt: true,
  taluka: true,
  escalationLevel: true,
  department: { select: { id: true, name: true } },
  category: { select: { id: true, subcategory: true } },
  resolutions: {
    orderBy: { resolvedAt: 'asc' },
    select: { resolvedAt: true, response: true },
  },
} satisfies Prisma.GrievanceSelect;

/** Numbers only, so protected cases can be included without revealing any. */
@Injectable()
export class ReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: ClockService,
  ) {}

  async performance(
    actor: Actor,
    range: ReportRange,
  ): Promise<PerformanceReport> {
    const rows = await this.prisma.grievance.findMany({
      where: {
        submittedAt: { not: null, ...dayRange(range) },
        departmentId: ownDepartment(actor),
      },
      select,
    });
    const cases = rows.map((row) => ({
      ...row,
      submittedAt: row.submittedAt!,
    }));
    const now = this.clock.now();
    const by = (key: (item: (typeof cases)[number]) => Named | null) =>
      [...groupBy(cases, key)].map(([, { name, items }]) => ({
        ...name,
        ...measure(items, now),
      }));
    return {
      total: measure(cases, now),
      byDepartment: by((item) => item.department),
      byCategory: by(
        ({ category }) =>
          category && { id: category.id, name: category.subcategory },
      ),
      byTaluka: by(
        ({ taluka }) => (taluka && { id: taluka, name: taluka }) || null,
      ).map(({ id: _id, ...rest }) => rest),
    };
  }

  async workload(actor: Actor): Promise<OfficerWorkload[]> {
    const now = this.clock.now();
    const officers = await this.prisma.user.findMany({
      where: {
        role: 'OFFICER',
        disabledAt: null,
        departmentId: ownDepartment(actor),
      },
      select: { id: true, name: true, role: true, departmentId: true },
      orderBy: [{ departmentId: 'asc' }, { name: 'asc' }],
    });
    const count = async (where: Prisma.DepartmentTaskWhereInput) => {
      const groups = await this.prisma.departmentTask.groupBy({
        by: ['assigneeId'],
        where: { ...where, assigneeId: { in: officers.map(({ id }) => id) } },
        _count: true,
      });
      return new Map(groups.map((g) => [g.assigneeId, g._count]));
    };
    const [open, overdue, finished] = await Promise.all([
      count({ status: { in: [...OPEN_TASK] } }),
      count({ status: { in: [...OPEN_TASK] }, dueAt: { lt: now } }),
      count({ completedAt: { gte: new Date(now.getTime() - 30 * DAY_MS) } }),
    ]);
    return officers.map(({ departmentId, ...officer }) => ({
      officer,
      departmentId,
      openTasks: open.get(officer.id) ?? 0,
      overdueTasks: overdue.get(officer.id) ?? 0,
      finishedLast30Days: finished.get(officer.id) ?? 0,
    }));
  }
}

interface Named {
  id: string;
  name: string;
}

/** Supervisors see their department. Senior officers and admins see all of them. */
const ownDepartment = (actor: Actor) =>
  actor.role === 'SUPERVISOR' ? requireDepartment(actor) : undefined;

function groupBy<T>(items: T[], key: (item: T) => Named | null) {
  const groups = new Map<string, { name: Named; items: T[] }>();
  for (const item of items) {
    const name = key(item);
    if (!name) continue;
    const group = groups.get(name.id) ?? { name, items: [] };
    group.items.push(item);
    groups.set(name.id, group);
  }
  return groups;
}
