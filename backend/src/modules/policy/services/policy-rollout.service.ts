import type { PolicyImportSummary } from '@hackfusion/shared';
import { Injectable } from '@nestjs/common';
import type { Prisma } from '../../../generated/prisma/client.js';
import { pickDutyOfficer, pickSupervisor } from '../../case-core/assignment.js';
import {
  notify,
  queueWorkOrder,
  recordHistory,
} from '../../case-core/case-events.js';
import {
  hasNewTargetDate,
  notifyCitizen,
} from '../../case-core/citizen-updates.js';
import { recordDepartment } from '../../case-core/department-updates.js';
import { FINISHED_CASE, OPEN_TASK } from '../../case-core/case-status.js';
import { finishDate } from '../../case-core/finish-date.js';
import { ClockService } from '../../clock/services/clock.service.js';
import {
  dueAt,
  type EffectivePolicy,
  findUnanswered,
  type PolicyRules,
} from '../domain/policy-rules.js';

type Tx = Prisma.TransactionClient;
type Counts = Pick<
  PolicyImportSummary,
  'casesReviewed' | 'casesChanged' | 'tasksMoved' | 'detailsRequested'
>;

const openCase = {
  tasks: { where: { status: { in: [...OPEN_TASK] } } },
  identity: { select: { conversation: { select: { citizenId: true } } } },
} satisfies Prisma.GrievanceInclude;
type OpenCase = Prisma.GrievanceGetPayload<{ include: typeof openCase }>;
type OpenTask = OpenCase['tasks'][number];

interface Rollout {
  tx: Tx;
  previous: PolicyRules | null;
  next: PolicyRules;
  now: Date;
  counts: Counts;
}

/** Moves open tickets to a new policy version. Finished ones keep the rules they were decided under. */
@Injectable()
export class PolicyRolloutService {
  constructor(private readonly clock: ClockService) {}

  async apply(
    tx: Tx,
    previous: PolicyRules | null,
    next: PolicyRules,
  ): Promise<Counts> {
    const cases = await tx.grievance.findMany({
      where: {
        categoryId: { not: null },
        status: { notIn: [...FINISHED_CASE] },
      },
      include: openCase,
    });
    const counts: Counts = {
      casesReviewed: cases.length,
      casesChanged: 0,
      tasksMoved: 0,
      detailsRequested: 0,
    };
    const rollout = { tx, previous, next, now: this.clock.now(), counts };
    for (const item of cases) await this.updateCase(rollout, item);
    return counts;
  }

  private async updateCase(rollout: Rollout, item: OpenCase) {
    const { tx, next } = rollout;
    const policy = next.find(item.categoryId!, item.taluka);
    if (!policy) {
      // The category left the policy, so a person must decide. Nothing is guessed.
      await tx.grievance.update({
        where: { id: item.id },
        data: { reviewRequired: true },
      });
      return;
    }
    const missingDetails = findUnanswered(
      policy.questions,
      item.answers as Record<string, unknown>,
    );
    if (item.submittedAt) {
      await this.updateSubmitted(
        rollout,
        { ...item, submittedAt: item.submittedAt },
        policy,
        missingDetails,
      );
    } else {
      await tx.grievance.update({
        where: { id: item.id },
        data: { missingDetails, policyVersionId: next.versionId },
      });
    }
  }

  private async updateSubmitted(
    rollout: Rollout,
    item: OpenCase & { submittedAt: Date },
    policy: EffectivePolicy,
    missingDetails: string[],
  ) {
    const { tx, previous, next, now } = rollout;
    const moved = hasNewDepartment(
      previous?.find(item.categoryId!, item.taluka),
      policy,
      item.departmentId,
    );
    const departmentId = moved ? policy.departmentId : item.departmentId;
    const assigneeId = moved
      ? await pickDutyOfficer(tx, policy.departmentId)
      : item.assigneeId;
    const newQuestions = missingDetails.filter(
      (field) => !item.missingDetails.includes(field),
    );
    for (const task of item.tasks) {
      await this.updateTask(rollout, item, task, assigneeId);
    }

    const updated = await tx.grievance.update({
      where: { id: item.id },
      data: {
        departmentId,
        assigneeId,
        slaDays: policy.slaDays,
        dueAt: await finishDate(
          tx,
          item.id,
          dueAt(item.submittedAt, policy.slaDays),
        ),
        policyVersionId: next.versionId,
        evidenceMode: policy.category.evidenceMode,
        autoResolutionAllowed: policy.category.autoResolutionAllowed,
        ...protections(item, policy),
        ...replyTimer(missingDetails, newQuestions, now),
        // The supervisor level belongs to whichever department now leads the case.
        ...(moved &&
          item.escalationLevel === 'SUPERVISOR' && {
            escalationOwnerId: await pickSupervisor(tx, policy.departmentId),
          }),
      },
    });
    if (newQuestions.length > 0)
      await this.askCitizen(rollout, item, newQuestions);

    const changes = describeChanges(item, updated, newQuestions);
    const gainedReview = !item.reviewRequired && policy.reviewRequired;
    if (changes.length === 0 && !gainedReview) return;
    rollout.counts.casesChanged++;
    const newDate = hasNewTargetDate(item, updated);
    const entry = await recordHistory(
      tx,
      updated,
      now,
      moved ? 'MOVED' : newDate ? 'DEADLINE_CHANGED' : 'RULES_CHANGED',
      [`Policy ${next.versionId} applied.`, ...changes].join(' '),
    );
    // The message about a move names the new date too.
    if (moved) {
      await notifyCitizen(tx, item.id, 'case.moved', entry.id);
    } else if (newDate) {
      await notifyCitizen(tx, item.id, 'case.deadline', entry.id);
    }
  }

  private async updateTask(
    { tx, previous, next, now, counts }: Rollout,
    item: OpenCase & { submittedAt: Date },
    task: OpenTask,
    leadOfficerId: string | null,
  ) {
    const policy = next.find(task.categoryId, item.taluka);
    if (!policy) return;
    const { departmentId, slaDays } = policy;
    const deadline = dueAt(item.submittedAt, slaDays);
    const before = previous?.find(task.categoryId, item.taluka);
    if (task.heldAt || !hasNewDepartment(before, policy, task.departmentId)) {
      await tx.departmentTask.update({
        where: { id: task.id },
        data: { slaDays, dueAt: deadline },
      });
      return;
    }

    const assigneeId = task.primary
      ? leadOfficerId
      : await pickDutyOfficer(tx, departmentId);
    await tx.departmentTask.update({
      where: { id: task.id },
      data: {
        slaDays,
        dueAt: deadline,
        departmentId,
        assigneeId,
        // The new department has not started, whatever the old one did.
        status: 'PENDING',
        startedAt: null,
      },
    });
    counts.tasksMoved++;
    // A pending request names the old department, so it no longer applies.
    await tx.transferRequest.updateMany({
      where: { taskId: task.id, status: 'PENDING' },
      data: {
        status: 'REJECTED',
        reviewNote: `Policy ${next.versionId} moved this task`,
        reviewedAt: now,
      },
    });
    const key = `policy:${next.versionId}:${task.id}`;
    await queueWorkOrder(tx, {
      key,
      kind: 'TRANSFER',
      grievanceId: item.id,
      taskId: task.id,
      departmentId,
      dueAt: deadline,
    });
    if (assigneeId) {
      await notify(tx, [assigneeId], {
        topic: 'task.assigned',
        key,
        grievanceId: item.id,
        variables: { taskId: task.id },
      });
    }
    // A new lead department is announced with the case itself.
    if (!task.primary) {
      await recordDepartment(
        tx,
        item.id,
        departmentId,
        'DEPARTMENT_ADDED',
        now,
      );
    }
  }

  private async askCitizen(
    { tx, next, counts }: Rollout,
    item: OpenCase,
    fields: string[],
  ) {
    counts.detailsRequested++;
    const citizenId = item.identity?.conversation.citizenId;
    if (!citizenId) return;
    await notify(tx, [citizenId], {
      topic: 'details.requested',
      key: `policy:${next.versionId}:${item.id}`,
      grievanceId: item.id,
      variables: { fields },
    });
  }
}

/**
 * Moves work only when the rule itself changed. A person who transferred a case by hand made a
 * decision that an unrelated policy update must not undo.
 */
function hasNewDepartment(
  before: EffectivePolicy | null | undefined,
  after: EffectivePolicy,
  currentId: string | null,
) {
  return (
    before?.departmentId !== after.departmentId &&
    currentId !== after.departmentId
  );
}

/** An update can add protection to an existing case. It never removes any. */
const protections = (item: OpenCase, policy: EffectivePolicy) => ({
  reviewRequired: item.reviewRequired || policy.reviewRequired,
  sensitive: item.sensitive || policy.category.sensitive,
  identityHiding: item.identityHiding || policy.category.identityHiding,
});

/** Restarts the reminder timer only for new questions, not on every update. */
const replyTimer = (missing: string[], added: string[], now: Date) => ({
  missingDetails: missing,
  ...(missing.length === 0 && { replyRequestedAt: null }),
  ...(added.length > 0 && { replyRequestedAt: now, replyReminders: 0 }),
});

function describeChanges(
  before: Pick<OpenCase, 'departmentId' | 'slaDays'>,
  after: Pick<OpenCase, 'departmentId' | 'slaDays'>,
  newQuestions: string[],
): string[] {
  const changes: string[] = [];
  if (before.departmentId !== after.departmentId) {
    changes.push(`Department ${before.departmentId} to ${after.departmentId}.`);
  }
  if (before.slaDays !== after.slaDays) {
    changes.push(
      `SLA ${before.slaDays} to ${after.slaDays} days from submission.`,
    );
  }
  if (newQuestions.length > 0) {
    changes.push(`New questions: ${newQuestions.join(', ')}.`);
  }
  return changes;
}
