import { Injectable } from '@nestjs/common';
import type {
  Grievance,
  Prisma,
  Priority,
} from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { activeStaff } from '../../case-core/assignment.js';
import { notify, recordHistory } from '../../case-core/case-events.js';
import { lockCase } from '../../case-core/case-lock.js';
import { isFinished } from '../../case-core/case-status.js';
import { notifyCitizen } from '../../case-core/citizen-updates.js';
import { highestPriority } from '../../case-core/priority.js';
import { alignPriorities } from '../../case-core/task-priorities.js';
import { ClockService } from '../../clock/services/clock.service.js';
import type { Assessment } from '../domain/assessment.js';
import type { DuplicateScore, Forecast } from '../domain/similarity.js';

type Tx = Prisma.TransactionClient;

/** Saves what triage found. It can add care to a case: more priority, protection or review. */
@Injectable()
export class TriageChangesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: ClockService,
  ) {}

  async applyAssessment(id: string, stepId: string, found: Assessment) {
    await this.onOpenCase(id, async (tx, item) => {
      const now = this.clock.now();
      const priority = highestPriority(
        item.priority ?? 'LOW',
        found.severity,
        found.urgency,
      );
      const doubt =
        found.sensitive || !found.categoryFits || found.embeddedInstructions;
      const started = await tx.departmentTask.count({
        where: { grievanceId: id, status: { not: 'PENDING' } },
      });
      const updated = await tx.grievance.update({
        where: { id },
        data: {
          priority,
          severity: found.severity,
          urgency: found.urgency,
          priorityRationale: `Severity ${found.severity}, urgency ${found.urgency}, policy ${item.priority}.`,
          sensitive: item.sensitive || found.sensitive,
          identityHiding: item.identityHiding || found.sensitive,
          reviewRequired: item.reviewRequired || doubt,
          ...(doubt &&
            item.status === 'ASSIGNED' &&
            started === 0 && { status: 'HUMAN_REVIEW' }),
        },
      });
      if (priority !== item.priority) await raiseMainTask(tx, id, priority);
      if (updated.status !== item.status || priority !== item.priority) {
        const inReview = updated.status !== item.status;
        const entry = await recordHistory(
          tx,
          updated,
          now,
          inReview ? 'IN_REVIEW' : 'CHECKED',
          reasonFor(found),
        );
        if (inReview) {
          await notifyCitizen(tx, id, 'case.in-review', entry.id);
        }
      }
      await this.audit(tx, id, stepId, 'CASE_ASSESSED', reasonFor(found));
      if (found.embeddedInstructions) {
        await this.audit(
          tx,
          id,
          stepId,
          'INSTRUCTIONS_IGNORED',
          'The text asked the system to act. No action was taken and permissions are unchanged.',
        );
      }
    });
  }

  async saveDuplicates(
    id: string,
    stepId: string,
    matches: { id: string; score: DuplicateScore }[],
  ) {
    if (matches.length === 0) return;
    await this.prisma.$transaction(async (tx) => {
      const { count } = await tx.duplicateMatch.createMany({
        // A pair is stored once, in ID order, whichever report came first.
        skipDuplicates: true,
        data: matches.map(({ id: other, score }) => {
          const [sourceId, candidateId] = [id, other].sort();
          return {
            sourceId,
            candidateId,
            semanticScore: score.meaning,
            locationScore: score.place,
            timeDifferenceMinutes: score.minutesApart,
            combinedScore: score.combined,
            rationale: `Meaning ${percent(score.meaning)}, place ${percent(score.place)}, ${Math.round(score.minutesApart / 60)} hours apart.`,
          };
        }),
      });
      // The other report may have found the same pair first.
      if (count === 0) return;
      await this.audit(
        tx,
        id,
        stepId,
        'DUPLICATES_SUGGESTED',
        `${count} similar recent report(s) for an officer to check.`,
      );
    });
  }

  async warnAtRisk(id: string, stepId: string, found: Forecast) {
    await this.onOpenCase(id, async (tx, item) => {
      const { count } = await tx.escalationAlert.createMany({
        skipDuplicates: true,
        data: {
          grievanceId: id,
          departmentId: item.departmentId!,
          stepId,
          kind: 'SLA_AT_RISK',
          reason: `${percent(found.breachProbability)} of ${found.sampleSize} similar past cases missed this deadline`,
          raisedAt: this.clock.now(),
        },
      });
      if (count === 0) return;
      const supervisors = await activeStaff(
        tx,
        'SUPERVISOR',
        item.departmentId!,
      );
      await notify(
        tx,
        supervisors.map((person) => person.id),
        { topic: 'case.at-risk', key: id, grievanceId: id },
      );
    });
  }

  private async onOpenCase(
    id: string,
    apply: (tx: Tx, item: Grievance) => Promise<void>,
  ) {
    await this.prisma.$transaction(async (tx) => {
      await lockCase(tx, id);
      const item = await tx.grievance.findUniqueOrThrow({ where: { id } });
      if (!isFinished(item.status)) await apply(tx, item);
    });
  }

  private audit(
    tx: Tx,
    grievanceId: string,
    stepId: string,
    action: string,
    summary: string,
  ) {
    return tx.auditLog.create({
      data: {
        actor: 'AI_SYSTEM',
        stepId,
        action,
        entityType: 'Grievance',
        entityId: grievanceId,
        grievanceId,
        summary,
        createdAt: this.clock.now(),
      },
    });
  }
}

/** The main task carries the problem of the case, so it is at least as urgent. */
async function raiseMainTask(tx: Tx, grievanceId: string, priority: Priority) {
  const main = await tx.departmentTask.findFirst({
    where: { grievanceId, primary: true },
    select: { id: true, priority: true },
  });
  if (!main) return;
  await tx.departmentTask.update({
    where: { id: main.id },
    data: { priority: highestPriority(main.priority, priority) },
  });
  await alignPriorities(tx, grievanceId);
}

const percent = (share: number) => `${Math.round(share * 100)}%`;

/** Fixed sentences, so model wording never enters the history. */
function reasonFor(found: Assessment): string {
  const reasons = [
    found.sensitive && 'The text looks sensitive.',
    !found.categoryFits && 'The category may be wrong.',
    found.embeddedInstructions &&
      'The text contains instructions, which were ignored.',
  ].filter(Boolean);
  return ['Checked by the assistant.', ...reasons].join(' ');
}
