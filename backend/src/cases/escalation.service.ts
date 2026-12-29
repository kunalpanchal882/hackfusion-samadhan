import { Injectable } from '@nestjs/common';
import type {
  EscalationLevel,
  EscalationTrigger,
  Grievance,
  Prisma,
} from '../generated/prisma/client.js';
import type { PolicyRules } from '../policy/policy-rules.js';
import {
  activeStaff,
  citizenOf,
  notify,
  pickSeniorOfficer,
  pickSupervisor,
  recordHistory,
} from '../tasks/case-support.js';

type Tx = Prisma.TransactionClient;

/** From the supplied brief, for a category that has left the active policy. */
const DEFAULT_HOURS = { SUPERVISOR: 24, SENIOR_OFFICER: 12 };

@Injectable()
export class EscalationService {
  /**
   * Moves a locked case up one level and starts that level's timer. Each trigger key counts once.
   * The submission date, `dueAt` and every earlier deadline stay on record. At the top level it
   * flags the case for human intervention instead.
   */
  async escalate(
    tx: Tx,
    rules: PolicyRules,
    item: Grievance,
    event: {
      trigger: EscalationTrigger;
      key: string;
      reason: string;
      now: Date;
    },
  ): Promise<boolean> {
    const seen = await tx.escalation.findUnique({
      where: { triggerKey: event.key },
    });
    if (seen) return false;

    const atTop = item.escalationLevel === 'SENIOR_OFFICER';
    const level: Exclude<EscalationLevel, 'OFFICER'> =
      item.escalationLevel === 'OFFICER' ? 'SUPERVISOR' : 'SENIOR_OFFICER';
    const ownerId = atTop
      ? item.escalationOwnerId
      : level === 'SUPERVISOR'
        ? await pickSupervisor(tx, item.departmentId!)
        : await pickSeniorOfficer(tx);
    const policy = rules.find(item.categoryId!, item.taluka)?.category;
    const hours =
      level === 'SUPERVISOR'
        ? (policy?.supervisorHours ?? DEFAULT_HOURS.SUPERVISOR)
        : (policy?.seniorOfficerHours ?? DEFAULT_HOURS.SENIOR_OFFICER);
    // A deadline missed at the top has no next level, so no new timer hides that it is late.
    const nextDueAt =
      atTop && event.trigger === 'DEADLINE_MISSED'
        ? null
        : new Date(event.now.getTime() + hours * 3_600_000);
    const attentionReason = atTop
      ? 'The senior officer level did not settle this case'
      : ownerId
        ? null
        : `No active ${level === 'SUPERVISOR' ? 'supervisor' : 'senior officer'} can take this case`;

    await tx.escalation.create({
      data: {
        grievanceId: item.id,
        triggerKey: event.key,
        trigger: event.trigger,
        fromLevel: item.escalationLevel,
        toLevel: level,
        fromOwnerId: item.escalationOwnerId ?? item.assigneeId,
        toOwnerId: ownerId,
        previousDueAt: item.escalationDueAt ?? item.dueAt,
        nextDueAt,
        reason: event.reason,
        createdAt: event.now,
      },
    });
    const updated = await tx.grievance.update({
      where: { id: item.id },
      data: {
        escalationLevel: level,
        escalationOwnerId: ownerId,
        ...(nextDueAt && { escalationDueAt: nextDueAt }),
        ...(attentionReason && {
          attentionFlaggedAt: item.attentionFlaggedAt ?? event.now,
          attentionReason,
        }),
      },
    });
    await recordHistory(tx, updated, event.now, event.reason, {
      dueAt: updated.escalationDueAt,
    });
    // Skips a kind that already has an open alert on this case.
    await tx.escalationAlert.createMany({
      skipDuplicates: true,
      data: [
        ...(event.trigger === 'DEADLINE_MISSED'
          ? (['SLA_BREACHED'] as const)
          : []),
        ...(attentionReason ? (['HUMAN_INTERVENTION'] as const) : []),
      ].map((kind) => ({
        grievanceId: item.id,
        departmentId: item.departmentId!,
        kind,
        reason: attentionReason ?? event.reason,
        raisedAt: event.now,
      })),
    });
    await tx.auditLog.create({
      data: {
        actor: 'SYSTEM',
        action: atTop ? 'INTERVENTION_FLAGGED' : 'CASE_ESCALATED',
        entityType: 'Grievance',
        entityId: item.id,
        grievanceId: item.id,
        summary: event.reason,
        metadata: { fromLevel: item.escalationLevel, toLevel: level },
        createdAt: event.now,
      },
    });

    const watchers = attentionReason
      ? [
          ...(await activeStaff(tx, 'SENIOR_OFFICER')),
          ...(await activeStaff(tx, 'ADMIN')),
        ].map(({ id }) => id)
      : [];
    if (attentionReason) {
      await notify(tx, watchers, {
        topic: 'case.intervention',
        key: event.key,
        grievanceId: item.id,
      });
    }
    if (ownerId && !atTop) {
      await notify(tx, [ownerId], {
        topic: 'case.escalated-to-you',
        key: event.key,
        grievanceId: item.id,
      });
    }
    const citizenId = await citizenOf(tx, item.id);
    if (citizenId && !atTop) {
      await notify(tx, [citizenId], {
        topic: 'case.escalated',
        key: event.key,
        grievanceId: item.id,
      });
    }
    return true;
  }
}
