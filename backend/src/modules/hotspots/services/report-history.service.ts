import { Injectable } from '@nestjs/common';
import { normalizePlace } from '../../../common/place.js';
import {
  LOOK_BACK_DAYS,
  PROBLEM_GROUPS,
  type ProblemGroup,
} from '../../../constants/hotspots.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { ClockService } from '../../clock/services/clock.service.js';
import type { Report } from '../domain/occurrences.js';

export interface PlaceReports {
  taluka: string;
  locality: string;
  group: ProblemGroup;
  reports: Report[];
}

/** Reads past and live cases as one history. Protected cases and unknown places are left out. */
@Injectable()
export class ReportHistoryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: ClockService,
  ) {}

  async byPlace(taluka?: string): Promise<PlaceReports[]> {
    const places = new Map<string, PlaceReports>();
    const add = (
      place: { taluka: string | null; locality: string | null },
      report: Report,
    ) => {
      const group = PROBLEM_GROUPS.find((g) =>
        g.categories.includes(report.category),
      );
      if (!group || !place.taluka || !place.locality) return;
      const key = [
        place.taluka,
        normalizePlace(place.locality),
        group.key,
      ].join('|');
      const known = places.get(key);
      if (known) known.reports.push(report);
      else {
        places.set(key, {
          taluka: place.taluka,
          locality: place.locality,
          group,
          reports: [report],
        });
      }
    };
    const since = new Date(
      this.clock.now().getTime() - LOOK_BACK_DAYS * 86_400_000,
    );
    for (const row of await this.past(since, taluka)) add(row, row.report);
    for (const row of await this.live(since, taluka)) add(row, row.report);
    return [...places.values()];
  }

  private async past(since: Date, taluka?: string) {
    const rows = await this.prisma.historicalGrievance.findMany({
      where: {
        taluka,
        submittedOn: { gte: since },
        sensitive: false,
        identityHiding: false,
      },
    });
    return rows.map((row) => ({
      taluka: row.taluka,
      locality: row.locality,
      report: {
        id: row.id,
        source: 'past' as const,
        category: row.category,
        categoryId: row.categoryId,
        reportedAt: row.submittedOn,
        repairedAt: row.resolvedOn,
        incidentId: null,
      },
    }));
  }

  private async live(since: Date, taluka?: string) {
    const rows = await this.prisma.grievance.findMany({
      where: {
        taluka,
        submittedAt: { gte: since },
        categoryId: { not: null },
        sensitive: false,
        identityHiding: false,
      },
      include: {
        category: { select: { category: true } },
        resolutions: { orderBy: { resolvedAt: 'desc' }, take: 1 },
      },
    });
    return rows.map((row) => {
      // A disputed fix did not repair anything.
      const repaired = ['RESOLVED', 'CLOSED'].includes(row.status);
      return {
        taluka: row.taluka,
        locality: row.locality,
        report: {
          id: row.id,
          source: 'live' as const,
          category: row.category!.category,
          categoryId: row.categoryId!,
          reportedAt: row.submittedAt!,
          repairedAt: repaired
            ? (row.resolutions[0]?.resolvedAt ?? null)
            : null,
          incidentId: row.incidentId,
        },
      };
    });
  }
}
