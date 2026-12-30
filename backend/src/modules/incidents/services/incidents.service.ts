import type {
  DuplicateMatch,
  Incident,
  MatchedReport,
} from '@hackfusion/shared';
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { redact } from '../../../common/redact.js';
import type { Grievance, Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Actor } from '../../auth/decorators/actor.js';
import { caseScope } from '../../case-core/case-access.js';
import { recordAudit, recordHistory } from '../../case-core/case-events.js';
import { lockCase } from '../../case-core/case-lock.js';
import { notifyCitizen } from '../../case-core/citizen-updates.js';
import { ClockService } from '../../clock/services/clock.service.js';

type Tx = Prisma.TransactionClient;
interface Pair {
  sourceId: string;
  candidateId: string;
}

/**
 * Groups reports of the same problem. Every report keeps its own reference, deadline and answer
 * from the citizen. Only a person can group them.
 */
@Injectable()
export class IncidentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: ClockService,
  ) {}

  async listMatches(actor: Actor): Promise<DuplicateMatch[]> {
    const scope = caseScope(actor);
    const matches = await this.prisma.duplicateMatch.findMany({
      where: {
        status: 'PENDING',
        OR: [{ source: scope }, { candidate: scope }],
        // A report can become protected after it was matched.
        source: { sensitive: false, identityHiding: false },
        candidate: { sensitive: false, identityHiding: false },
      },
      include: { source: true, candidate: true },
      orderBy: { combinedScore: 'desc' },
      take: 100,
    });
    return matches.map((match) => ({
      sourceId: match.sourceId,
      candidateId: match.candidateId,
      score: match.combinedScore,
      likeness: match.semanticScore,
      samePlace: match.locationScore === 1,
      hoursApart: Math.round(match.timeDifferenceMinutes / 60),
      reports: [toReport(match.source), toReport(match.candidate)],
    }));
  }

  /** Joins both reports, and any others already grouped with either, into one incident. */
  async confirm(actor: Actor, pair: Pair): Promise<Incident> {
    const id = await this.decide(actor, pair, 'CONFIRMED', async (tx, both) => {
      const now = this.clock.now();
      const existing = both.flatMap((item) => item.incidentId ?? []);
      const [keep, merge] = [...new Set(existing)].sort();
      const incidentId = keep ?? (await this.create(tx, both));
      const joining = merge
        ? await tx.grievance.findMany({ where: { incidentId: merge } })
        : [];
      const members = [...both, ...joining].filter(
        (item, index, all) =>
          item.incidentId !== incidentId &&
          all.findIndex((other) => other.id === item.id) === index,
      );
      for (const item of members) {
        const updated = await tx.grievance.update({
          where: { id: item.id },
          data: { incidentId },
        });
        const entry = await recordHistory(
          tx,
          updated,
          now,
          'GROUPED',
          'Grouped with related reports.',
        );
        // Someone whose group is merged already knows that others reported it.
        if (!item.incidentId) {
          await notifyCitizen(tx, item.id, 'case.grouped', entry.id);
        }
      }
      if (merge) await tx.incident.delete({ where: { id: merge } });
      return incidentId;
    });
    return this.get(actor, id);
  }

  async dismiss(actor: Actor, pair: Pair): Promise<void> {
    await this.decide(actor, pair, 'DISMISSED', () => Promise.resolve(''));
  }

  /** Undoes a wrong grouping. An incident with one report left is no longer a group. */
  async remove(actor: Actor, id: string, grievanceId: string): Promise<void> {
    await this.get(actor, id);
    await this.prisma.$transaction(async (tx) => {
      await lockCase(tx, grievanceId);
      const { count } = await tx.grievance.updateMany({
        where: { id: grievanceId, incidentId: id },
        data: { incidentId: null },
      });
      if (count === 0) {
        throw new NotFoundException('This report is not in the incident');
      }
      const now = this.clock.now();
      const item = await tx.grievance.findUniqueOrThrow({
        where: { id: grievanceId },
      });
      const entry = await recordHistory(
        tx,
        item,
        now,
        'UNGROUPED',
        'Removed from related reports.',
      );
      await notifyCitizen(tx, grievanceId, 'case.ungrouped', entry.id);
      await recordAudit(tx, {
        actor,
        action: 'REPORT_UNGROUPED',
        entityType: 'Grievance',
        entityId: grievanceId,
        grievanceId,
        metadata: { incidentId: id },
        now,
      });
    });
  }

  async list(actor: Actor): Promise<Incident[]> {
    const incidents = await this.prisma.incident.findMany({
      where: { grievances: { some: caseScope(actor) } },
      include: { grievances: { orderBy: { submittedAt: 'asc' } } },
      orderBy: { startedAt: 'desc' },
      take: 100,
    });
    return incidents.map(toIncident);
  }

  async get(actor: Actor, id: string): Promise<Incident> {
    const incident = await this.prisma.incident.findFirst({
      where: { id, grievances: { some: caseScope(actor) } },
      include: { grievances: { orderBy: { submittedAt: 'asc' } } },
    });
    if (!incident) throw new NotFoundException('Incident not found');
    return toIncident(incident);
  }

  private async decide(
    actor: Actor,
    { sourceId, candidateId }: Pair,
    status: 'CONFIRMED' | 'DISMISSED',
    apply: (tx: Tx, both: Grievance[]) => Promise<string>,
  ): Promise<string> {
    const scope = caseScope(actor);
    const key = { sourceId_candidateId: { sourceId, candidateId } };
    const visible = await this.prisma.duplicateMatch.findFirst({
      where: {
        sourceId,
        candidateId,
        OR: [{ source: scope }, { candidate: scope }],
      },
    });
    if (!visible) throw new NotFoundException('Match not found');
    return this.prisma.$transaction(async (tx) => {
      // Matches are stored in ID order, so two decisions never wait for each other.
      await lockCase(tx, sourceId);
      await lockCase(tx, candidateId);
      const now = this.clock.now();
      const { count } = await tx.duplicateMatch.updateMany({
        where: { sourceId, candidateId, status: 'PENDING' },
        data: { status, reviewerId: actor.userId, reviewedAt: now },
      });
      if (count === 0) {
        throw new ConflictException('This match was already decided');
      }
      const match = await tx.duplicateMatch.findUniqueOrThrow({
        where: key,
        include: { source: true, candidate: true },
      });
      const both = [match.source, match.candidate];
      if (
        status === 'CONFIRMED' &&
        both.some((item) => item.sensitive || item.identityHiding)
      ) {
        throw new ConflictException('A protected case cannot be grouped');
      }
      const result = await apply(tx, both);
      for (const item of both) {
        await recordAudit(tx, {
          actor,
          action: `DUPLICATE_${status}`,
          entityType: 'Grievance',
          entityId: item.id,
          grievanceId: item.id,
          metadata: { sourceId, candidateId },
          now,
        });
      }
      return result;
    });
  }

  private async create(tx: Tx, both: Grievance[]): Promise<string> {
    const [first] = [...both].sort(
      (a, b) => a.submittedAt!.getTime() - b.submittedAt!.getTime(),
    );
    const category = await tx.grievanceCategory.findUniqueOrThrow({
      where: { id: first.categoryId! },
    });
    const incident = await tx.incident.create({
      data: {
        summary: category.subcategory,
        categoryId: category.id,
        taluka: first.taluka!,
        locality: first.locality,
        startedAt: first.submittedAt!,
      },
    });
    return incident.id;
  }
}

const toReport = (item: Grievance): MatchedReport => ({
  id: item.id,
  reference: item.reference,
  status: item.status,
  description: item.description && redact(item.description),
  taluka: item.taluka,
  locality: item.locality,
  submittedAt: item.submittedAt?.toISOString() ?? null,
  incidentId: item.incidentId,
});

const toIncident = (
  item: Prisma.IncidentGetPayload<{ include: { grievances: true } }>,
): Incident => ({
  id: item.id,
  summary: item.summary,
  taluka: item.taluka,
  locality: item.locality,
  startedAt: item.startedAt.toISOString(),
  reports: item.grievances.map((report) => {
    const { description: _description, ...rest } = toReport(report);
    return rest;
  }),
});
