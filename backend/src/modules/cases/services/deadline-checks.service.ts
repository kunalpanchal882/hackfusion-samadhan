import { Inject, Injectable, Logger } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import { ClockService } from '../../clock/services/clock.service.js';
import { ENV } from '../../../config/config.module.js';
import type { Env } from '../../../config/env.js';
import {
  REMINDER_AFTER_MS,
  SILENT_REASON,
  URGENT_DRAFT_AFTER_MS,
  URGENT_PRIORITIES,
  VERY_URGENT,
} from '../../../constants/cases.js';
import type { Grievance, Prisma } from '../../../generated/prisma/client.js';
import type { PolicyRules } from '../../policy/domain/policy-rules.js';
import { PolicyService } from '../../policy/services/policy.service.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { activeStaff, citizenOf } from '../../case-core/assignment.js';
import {
  FINISHED_CASE,
  isFinished,
  OPEN_TASK,
} from '../../case-core/case-status.js';
import { lockCase } from '../../case-core/case-lock.js';
import { notify } from '../../case-core/case-events.js';
import { PlanRoundsService } from '../../plans/services/plan-rounds.service.js';
import { RevealClosingService } from '../../reveals/services/reveal-closing.service.js';
import { UrgentDraftsService } from './urgent-drafts.service.js';
import { EscalationService } from './escalation.service.js';

type Tx = Prisma.TransactionClient;

/** Finds missed deadlines and unanswered requests. Safe to run at any time and any number of times. */
@Injectable()
export class DeadlineChecksService {
  private readonly logger = new Logger(DeadlineChecksService.name);
  private running = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly policy: PolicyService,
    private readonly escalation: EscalationService,
    private readonly urgentDrafts: UrgentDraftsService,
    private readonly reveals: RevealClosingService,
    private readonly plans: PlanRoundsService,
    private readonly clock: ClockService,
    @Inject(ENV) private readonly env: Env,
  ) {}

  @Interval(60_000)
  async onInterval() {
    // Tests call `run` themselves, so timing never decides their result.
    if (this.env.NODE_ENV === 'test' || this.running) return;
    this.running = true;
    try {
      await this.run();
    } catch (error) {
      this.logger.error(`Deadline checks failed: ${String(error)}`);
    } finally {
      this.running = false;
    }
  }

  async run() {
    const now = this.clock.now();
    const late = await this.prisma.grievance.findMany({
      where: {
        submittedAt: { not: null },
        status: { notIn: [...FINISHED_CASE] },
        OR: [
          { escalationLevel: 'OFFICER', dueAt: { lt: now } },
          {
            escalationLevel: 'OFFICER',
            tasks: { some: { ...openLead, dueAt: { lt: now } } },
          },
          { escalationLevel: { not: 'OFFICER' }, escalationDueAt: { lt: now } },
        ],
      },
      select: { id: true },
    });
    const silent = await this.prisma.grievance.findMany({
      where: {
        replyRequestedAt: {
          lte: new Date(now.getTime() - REMINDER_AFTER_MS[0]),
        },
        replyReminders: { lt: REMINDER_AFTER_MS.length },
        status: { notIn: ['CLOSED', 'CANCELLED'] },
      },
      select: { id: true },
    });
    const unsent = await this.prisma.grievance.findMany({
      where: {
        status: 'DRAFT',
        attentionFlaggedAt: null,
        category: { defaultPriority: VERY_URGENT, active: true },
        replyRequestedAt: {
          lte: new Date(now.getTime() - URGENT_DRAFT_AFTER_MS),
        },
      },
      select: { id: true },
    });
    return {
      urgentDrafts: await this.each(unsent, (tx, rules, item) =>
        this.urgentDrafts.alert(tx, rules, item, now),
      ),
      escalated: await this.each(late, (tx, rules, item) =>
        this.missedDeadline(tx, rules, item, now),
      ),
      reminded: await this.each(silent, (tx, _rules, item) =>
        this.remind(tx, item, now),
      ),
      votesClosed: await this.reveals.closeEnded(),
      votersReminded: await this.reveals.remindVoters(),
      plansClosed: await this.plans.closeEnded(),
    };
  }

  /** One transaction per case, so one failure does not stop the others. */
  private async each(
    found: { id: string }[],
    apply: (tx: Tx, rules: PolicyRules, item: Grievance) => Promise<boolean>,
  ): Promise<number> {
    let count = 0;
    for (const { id } of found) {
      try {
        const done = await this.prisma.$transaction(async (tx) => {
          const rules = await this.policy.activeRules(tx);
          await lockCase(tx, id);
          // Reload after locking: someone may have acted since the search.
          const item = await tx.grievance.findUniqueOrThrow({ where: { id } });
          return apply(tx, rules, item);
        });
        if (done) count++;
      } catch (error) {
        this.logger.error(`Check failed for case ${id}: ${String(error)}`);
      }
    }
    return count;
  }

  private async missedDeadline(
    tx: Tx,
    rules: PolicyRules,
    item: Grievance,
    now: Date,
  ) {
    const deadline =
      item.escalationLevel === 'OFFICER'
        ? await officerDeadline(tx, item)
        : item.escalationDueAt;
    if (isFinished(item.status) || !deadline || deadline >= now) return false;
    return this.escalation.escalate(tx, rules, item, {
      trigger: 'DEADLINE_MISSED',
      key: `missed:${item.id}:${item.escalationLevel}:${deadline.toISOString()}`,
      reason: `The ${item.escalationLevel.toLowerCase().replace('_', ' ')} deadline was missed.`,
      now,
    });
  }

  private async remind(tx: Tx, item: Grievance, now: Date) {
    if (!item.replyRequestedAt) return false;
    const waited = now.getTime() - item.replyRequestedAt.getTime();
    const stage = REMINDER_AFTER_MS.filter((after) => waited >= after).length;
    if (stage <= item.replyReminders) return false;

    const topic =
      item.status === 'DRAFT'
        ? 'reminder.draft'
        : item.status === 'RESOLVED'
          ? 'reminder.resolution'
          : 'reminder.details';
    const key = `${item.id}:${item.replyRequestedAt.toISOString()}:${stage}`;
    const citizenId = await citizenOf(tx, item.id);
    if (citizenId) {
      const resolution =
        topic === 'reminder.resolution'
          ? await tx.resolution.findFirst({
              where: { grievanceId: item.id },
              orderBy: { resolvedAt: 'desc' },
              select: { id: true },
            })
          : null;
      await notify(tx, [citizenId], {
        topic,
        key,
        grievanceId: item.id,
        // A reply on WhatsApp must answer exactly this resolution.
        variables: resolution ? { resolutionId: resolution.id } : {},
      });
    }
    const flag =
      item.submittedAt !== null &&
      !item.attentionFlaggedAt &&
      (item.sensitive || URGENT_PRIORITIES.includes(item.priority ?? ''));
    await tx.grievance.update({
      where: { id: item.id },
      data: {
        replyReminders: stage,
        ...(flag && {
          attentionFlaggedAt: now,
          attentionReason: SILENT_REASON,
        }),
      },
    });
    if (flag) {
      const supervisors = await activeStaff(
        tx,
        'SUPERVISOR',
        item.departmentId!,
      );
      await notify(
        tx,
        [item.assigneeId, ...supervisors.map(({ id }) => id)].filter(
          (id) => id !== null,
        ),
        { topic: 'case.citizen-silent', key, grievanceId: item.id },
      );
    }
    return true;
  }
}

const openLead = {
  primary: true,
  status: { in: [...OPEN_TASK] },
} satisfies Prisma.DepartmentTaskWhereInput;

/** The lead department's own date while it works, and then the date for all departments. */
async function officerDeadline(tx: Tx, item: Grievance) {
  const lead = await tx.departmentTask.findFirst({
    where: { ...openLead, grievanceId: item.id },
    select: { dueAt: true },
  });
  return lead?.dueAt ?? item.dueAt;
}
