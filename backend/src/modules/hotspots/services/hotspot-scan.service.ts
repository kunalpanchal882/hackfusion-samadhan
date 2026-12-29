import { Inject, Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { normalizePlace } from '../../../common/place.js';
import { ENV } from '../../../config/config.module.js';
import type { Env } from '../../../config/env.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { activeStaff } from '../../case-core/assignment.js';
import { notify } from '../../case-core/case-events.js';
import { ClockService } from '../../clock/services/clock.service.js';
import { indiaDate } from '../../policy/domain/policy-rules.js';
import { checkRecurrence, type Occurrence } from '../domain/occurrences.js';
import {
  type PlaceReports,
  ReportHistoryService,
} from './report-history.service.js';

type Tx = Prisma.TransactionClient;
/** Any fixed number works, as long as nothing else in this database uses it. */
const SCAN_LOCK = 7_301_002;

/** Looks for places where a problem keeps coming back, and proposes an inspection. */
@Injectable()
export class HotspotScanService {
  private readonly logger = new Logger(HotspotScanService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly history: ReportHistoryService,
    private readonly clock: ClockService,
    @Inject(ENV) private readonly env: Env,
  ) {}

  @Cron('0 2 * * *', { timeZone: 'Asia/Kolkata' })
  async onSchedule() {
    if (this.env.NODE_ENV === 'test') return;
    try {
      await this.run();
    } catch (error) {
      this.logger.error(`Hotspot scan failed: ${(error as Error).name}`);
    }
  }

  /** Safe to repeat. Returns the number of new proposals. */
  async run(): Promise<{ proposed: number }> {
    const places = await this.history.byPlace();
    const found = places.flatMap((place) => {
      const { recurring, occurrences } = checkRecurrence(place.reports);
      return recurring ? [{ place, occurrences }] : [];
    });
    const proposed = await this.prisma.$transaction(
      async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(${SCAN_LOCK}::bigint)`;
        let created = 0;
        for (const { place, occurrences } of found) {
          if (await this.propose(tx, place, occurrences)) created++;
        }
        if (created > 0) await this.tellSeniorOfficers(tx);
        return created;
      },
      { timeout: 60_000 },
    );
    return { proposed };
  }

  private async propose(
    tx: Tx,
    { taluka, locality, group, reports }: PlaceReports,
    occurrences: Occurrence[],
  ): Promise<boolean> {
    const lastOccurredOn = new Date(
      `${indiaDate(occurrences.at(-1)!.startedAt)}T00:00:00Z`,
    );
    const earlier = (
      await tx.hotspot.findMany({
        where: { taluka, problemGroup: group.key },
        orderBy: { createdAt: 'desc' },
      })
    ).find((h) => normalizePlace(h.locality) === normalizePlace(locality));
    const open = earlier?.status === 'PROPOSED' ? earlier : null;
    // Someone already looked at this. Only a newer occurrence is news.
    if (earlier && !open && earlier.lastOccurredOn >= lastOccurredOn) {
      return false;
    }
    const cases = occurrences.flatMap((occurrence, index) =>
      occurrence.reports.map((report) => ({
        occurrence: index + 1,
        occurredOn: new Date(`${indiaDate(report.reportedAt)}T00:00:00Z`),
        ...(report.source === 'past'
          ? { historicalId: report.id }
          : { grievanceId: report.id }),
      })),
    );
    const details = {
      lastOccurredOn,
      possibleCause: group.possibleCause,
      proposedInspection: group.inspection,
      uncertainty: describeUncertainty(reports.length, occurrences.length),
    };
    if (open) {
      await tx.hotspotCase.deleteMany({ where: { hotspotId: open.id } });
      await tx.hotspot.update({
        where: { id: open.id },
        data: { ...details, cases: { create: cases } },
      });
      return false;
    }
    await tx.hotspot.create({
      data: {
        ...details,
        taluka,
        locality,
        problemGroup: group.key,
        createdAt: this.clock.now(),
        cases: { create: cases },
      },
    });
    return true;
  }

  /** One message per day, however many places were found. */
  private async tellSeniorOfficers(tx: Tx) {
    const people = await activeStaff(tx, 'SENIOR_OFFICER');
    await notify(
      tx,
      people.map(({ id }) => id),
      { topic: 'hotspots.found', key: indiaDate(this.clock.now()) },
    );
  }
}

const describeUncertainty = (reports: number, occurrences: number) =>
  `This is a pattern in ${reports} reports over ${occurrences} separate occurrences, not proof of a cause. The reports name only a locality, so they may be about different spots. An inspection must confirm it.`;
