import type { MapFilter, MapResult } from '@hackfusion/shared';
import { Injectable } from '@nestjs/common';
import type { Prisma } from '../../../generated/prisma/client.js';
import { TALUKA_CENTERS } from '../../../constants/talukas.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Actor } from '../../auth/decorators/actor.js';
import { caseScope } from '../../case-core/case-access.js';
import { FINISHED_CASE, isFinished } from '../../case-core/case-status.js';
import { ClockService } from '../../clock/services/clock.service.js';
import { summarizeAreas } from '../domain/areas.js';
import { dayRange } from '../domain/date-range.js';

const open = { status: { notIn: [...FINISHED_CASE] } };

/**
 * Where problems are. Staff see the localities of cases they may open. Citizens and admins see
 * larger areas without small numbers. Protected cases are never placed on the map.
 */
@Injectable()
export class MapService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: ClockService,
  ) {}

  async areas(actor: Actor, filter: MapFilter): Promise<MapResult> {
    const isPublic = actor.role === 'CITIZEN' || actor.role === 'ADMIN';
    const now = this.clock.now();
    const selected: Prisma.GrievanceWhereInput = {
      AND: [
        isPublic ? {} : caseScope(actor),
        {
          submittedAt: { not: null, ...dayRange(filter) },
          taluka: filter.taluka,
          departmentId: filter.departmentId,
          categoryId: filter.categoryId,
          priority: filter.priority,
        },
        filter.state === 'all' ? {} : open,
        filter.state === 'overdue' ? { dueAt: { lt: now } } : {},
      ],
    };
    const protectedCase = {
      OR: [{ sensitive: true }, { identityHiding: true }],
    };
    const [cases, protectedCases] = await Promise.all([
      this.prisma.grievance.findMany({
        where: { AND: [selected, { NOT: protectedCase }] },
        select: {
          id: true,
          incidentId: true,
          taluka: true,
          locality: true,
          status: true,
          dueAt: true,
          submittedAt: true,
          category: { select: { category: true } },
        },
      }),
      isPublic
        ? null
        : this.prisma.grievance.count({
            where: { AND: [selected, protectedCase] },
          }),
    ]);
    return {
      protectedCases,
      places: Object.entries(TALUKA_CENTERS).map(
        ([taluka, [latitude, longitude]]) => ({ taluka, latitude, longitude }),
      ),
      areas: summarizeAreas(
        cases.map((item) => ({
          id: item.id,
          incidentId: item.incidentId,
          taluka: item.taluka,
          locality: item.locality,
          category: item.category?.category ?? null,
          submittedAt: item.submittedAt!,
          open: !isFinished(item.status),
          overdue: item.dueAt !== null && item.dueAt < now,
        })),
        { isPublic },
      ),
    };
  }
}
