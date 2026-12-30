import { Injectable } from '@nestjs/common';
import type {
  AlertKind,
  EscalationLevel,
  EscalationTrigger,
  Grievance,
  Prisma,
} from '../../../generated/prisma/client.js';
import type { PolicyRules } from '../../policy/domain/policy-rules.js';
import {
  activeStaff,
  citizenOf,
  pickSeniorOfficer,
  pickSupervisor,
} from '../../case-core/assignment.js';
import { notify, recordHistory } from '../../case-core/case-events.js';

type Tx = Prisma.TransactionClient;

/** From the supplied brief, for a category that has left the active policy. */
const DEFAULT_HOURS = { SUPERVISOR: 24, SENIOR_OFFICER: 12 };

interface EscalationEvent {
  trigger: EscalationTrigger;
  /** Each key counts once, however often the trigger fires. */
  key: string;
  reason: string;
  now: Date;
}

interface NextStep {
  level: Exclude<EscalationLevel, 'OFFICER'>;
  ownerId: string | null;
  dueAt: Date | null;
  /** The senior officer level already had the case. */
  atTop: boolean;
  attentionReason: string | null;
}

@Injectable()
export class EscalationService {
  /**
   * Moves a locked case up one level and starts that level's timer. The submission date, `dueAt`
   * and every earlier deadline stay on record. At the top level it flags the case for human
   * intervention instead.
   */
  async escalate(
    tx: Tx,
    rules: PolicyRules,
    item: Grievance,
    event: EscalationEvent,
  ): Promise<boolean> {
    const seen = await tx.escalation.findUnique({
      where: { triggerKey: event.key },
    });
    if (seen) return false;

    const next = await this.decide(tx, rules, item, event);
    await tx.escalation.create({
      data: {
        grievanceId: item.id,
        triggerKey: event.key,
        trigger: event.trigger,
        fromLevel: item.escalationLevel,
        toLevel: next.level,
        fromOwnerId: item.escalationOwnerId ?? item.assigneeId,
        toOwnerId: next.ownerId,
        previousDueAt: item.escalationDueAt ?? item.dueAt,
        nextDueAt: next.dueAt,
        reason: event.reason,
        createdAt: event.now,
      },
    });
    const updated = await tx.grievance.update({
      where: { id: item.id },
      data: {
        escalationLevel: next.level,
        escalationOwnerId: next.ownerId,
        ...(next.dueAt && { escalationDueAt: next.dueAt }),
        ...(next.attentionReason && {
          attentionFlaggedAt: item.attentionFlaggedAt ?? event.now,
          attentionReason: next.attentionReason,
        }),
      },
    });
    await recordHistory(
      tx,
      updated,
      event.now,
      next.atTop ? 'FLAGGED' : 'ESCALATED',
      event.reason,
    );
    await this.raiseAlerts(tx, item, event, next);
    await this.tellPeople(tx, item.id, event, next);
    return true;
  }

  private async decide(
    tx: Tx,
    rules: PolicyRules,
    item: Grievance,
    { trigger, now }: EscalationEvent,
  ): Promise<NextStep> {
    const policy = rules.find(item.categoryId!, item.taluka)?.category;
    const hoursFrom = (hours: number) =>
      new Date(now.getTime() + hours * 3_600_000);
    const seniorHours =
      policy?.seniorOfficerHours ?? DEFAULT_HOURS.SENIOR_OFFICER;

    if (item.escalationLevel === 'SENIOR_OFFICER') {
      return {
        level: 'SENIOR_OFFICER',
        ownerId: item.escalationOwnerId,
        // A deadline missed at the top has no next level, so no new timer hides that it is late.
        dueAt: trigger === 'DEADLINE_MISSED' ? null : hoursFrom(seniorHours),
        atTop: true,
        attentionReason: 'The senior officer level did not settle this case',
      };
    }
    const toSupervisor = item.escalationLevel === 'OFFICER';
    const ownerId = toSupervisor
      ? await pickSupervisor(tx, item.departmentId!)
      : await pickSeniorOfficer(tx);
    return {
      level: toSupervisor ? 'SUPERVISOR' : 'SENIOR_OFFICER',
      ownerId,
      dueAt: hoursFrom(
        toSupervisor
          ? (policy?.supervisorHours ?? DEFAULT_HOURS.SUPERVISOR)
          : seniorHours,
      ),
      atTop: false,
      attentionReason: ownerId
        ? null
        : `No active ${toSupervisor ? 'supervisor' : 'senior officer'} can take this case`,
    };
  }

  private async raiseAlerts(
    tx: Tx,
    item: Grievance,
    event: EscalationEvent,
    next: NextStep,
  ) {
    const kinds: AlertKind[] = [];
    if (event.trigger === 'DEADLINE_MISSED') kinds.push('SLA_BREACHED');
    if (next.attentionReason) kinds.push('HUMAN_INTERVENTION');
    // Skips a kind that already has an open alert on this case.
    await tx.escalationAlert.createMany({
      skipDuplicates: true,
      data: kinds.map((kind) => ({
        grievanceId: item.id,
        departmentId: item.departmentId!,
        kind,
        reason: next.attentionReason ?? event.reason,
        raisedAt: event.now,
      })),
    });
    await tx.auditLog.create({
      data: {
        actor: 'SYSTEM',
        action: next.atTop ? 'INTERVENTION_FLAGGED' : 'CASE_ESCALATED',
        entityType: 'Grievance',
        entityId: item.id,
        grievanceId: item.id,
        summary: event.reason,
        metadata: { fromLevel: item.escalationLevel, toLevel: next.level },
        createdAt: event.now,
      },
    });
  }

  private async tellPeople(
    tx: Tx,
    grievanceId: string,
    { key, trigger }: EscalationEvent,
    next: NextStep,
  ) {
    if (next.attentionReason) {
      const watchers = [
        ...(await activeStaff(tx, 'SENIOR_OFFICER')),
        ...(await activeStaff(tx, 'ADMIN')),
      ];
      await notify(
        tx,
        watchers.map(({ id }) => id),
        { topic: 'case.intervention', key, grievanceId },
      );
    }
    if (next.atTop) return;
    if (next.ownerId) {
      await notify(tx, [next.ownerId], {
        topic: 'case.escalated-to-you',
        key,
        grievanceId,
      });
    }
    // After a dispute, the message about reopening already says who has it now.
    if (trigger === 'CITIZEN_DISPUTE') return;
    const citizenId = await citizenOf(tx, grievanceId);
    if (citizenId) {
      await notify(tx, [citizenId], {
        topic: 'case.escalated',
        key,
        grievanceId,
      });
    }
  }
}
