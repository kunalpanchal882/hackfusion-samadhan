import type {
  checkHotspotSchema,
  decideHotspotSchema,
  Hotspot,
  HotspotCheck,
  listHotspotsSchema,
} from '@hackfusion/shared';
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { z } from 'zod';
import { normalizePlace } from '../../../common/place.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Actor } from '../../auth/decorators/actor.js';
import { ClockService } from '../../clock/services/clock.service.js';
import { indiaDate } from '../../policy/domain/policy-rules.js';
import { checkRecurrence } from '../domain/occurrences.js';
import { ReportHistoryService } from './report-history.service.js';

const include = {
  reviewer: { select: { id: true, name: true, role: true } },
  cases: {
    orderBy: [{ occurrence: 'asc' }, { occurredOn: 'asc' }],
    include: { grievance: { select: { reference: true } } },
  },
} satisfies Prisma.HotspotInclude;

@Injectable()
export class HotspotsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly history: ReportHistoryService,
    private readonly clock: ClockService,
  ) {}

  async list({
    status,
  }: z.output<typeof listHotspotsSchema>): Promise<Hotspot[]> {
    const items = await this.prisma.hotspot.findMany({
      where: { status },
      include,
      orderBy: { lastOccurredOn: 'desc' },
      take: 100,
    });
    return items.map(toView);
  }

  /** Explains one place, also when it is not a hotspot. */
  async check({
    taluka,
    locality,
    problemGroup,
  }: z.output<typeof checkHotspotSchema>): Promise<HotspotCheck> {
    const place = (await this.history.byPlace(taluka)).find(
      (item) =>
        item.group.key === problemGroup &&
        normalizePlace(item.locality) === normalizePlace(locality),
    );
    const result = checkRecurrence(place?.reports ?? []);
    const references = await this.references(
      result.occurrences.flatMap((o) =>
        o.reports.filter((r) => r.source === 'live').map((r) => r.id),
      ),
    );
    return {
      recurring: result.recurring,
      reason: result.reason,
      occurrences: result.occurrences.map((occurrence) => ({
        startedOn: indiaDate(occurrence.startedAt),
        repairedOn: occurrence.repairedAt && indiaDate(occurrence.repairedAt),
        cases: occurrence.reports.map((report) => ({
          id: report.id,
          reference: references.get(report.id) ?? report.id,
          category: report.category,
          reportedOn: indiaDate(report.reportedAt),
        })),
      })),
    };
  }

  async decide(
    actor: Actor,
    id: string,
    { approve, note }: z.output<typeof decideHotspotSchema>,
  ): Promise<Hotspot> {
    const exists = await this.prisma.hotspot.count({ where: { id } });
    if (!exists) throw new NotFoundException('Hotspot not found');
    const now = this.clock.now();
    await this.prisma.$transaction(async (tx) => {
      const { count } = await tx.hotspot.updateMany({
        where: { id, status: 'PROPOSED' },
        data: {
          status: approve ? 'INSPECTION_APPROVED' : 'DISMISSED',
          reviewerId: actor.userId,
          reviewNote: note,
          reviewedAt: now,
        },
      });
      if (count === 0) {
        throw new ConflictException('This hotspot was already reviewed');
      }
      await tx.auditLog.create({
        data: {
          actor: 'HUMAN_OFFICER',
          userId: actor.userId,
          action: approve ? 'INSPECTION_APPROVED' : 'HOTSPOT_DISMISSED',
          entityType: 'Hotspot',
          entityId: id,
          summary: `Hotspot reviewed by ${actor.role}`,
          createdAt: now,
        },
      });
    });
    return toView(
      await this.prisma.hotspot.findUniqueOrThrow({ where: { id }, include }),
    );
  }

  private async references(ids: string[]): Promise<Map<string, string>> {
    const rows = await this.prisma.grievance.findMany({
      where: { id: { in: ids } },
      select: { id: true, reference: true },
    });
    return new Map(rows.map((row) => [row.id, row.reference ?? row.id]));
  }
}

const toView = (
  item: Prisma.HotspotGetPayload<{ include: typeof include }>,
): Hotspot => ({
  id: item.id,
  taluka: item.taluka,
  locality: item.locality,
  problemGroup: item.problemGroup,
  status: item.status,
  possibleCause: item.possibleCause,
  uncertainty: item.uncertainty,
  proposedInspection: item.proposedInspection,
  cases: item.cases.map((entry) => ({
    occurrence: entry.occurrence,
    reference: entry.grievance?.reference ?? entry.historicalId ?? '',
    occurredOn: entry.occurredOn.toISOString().slice(0, 10),
  })),
  reviewer: item.reviewer,
  reviewNote: item.reviewNote,
  createdAt: item.createdAt.toISOString(),
});
