import type { CaseDetail, reviewCaseSchema } from '@hackfusion/shared';
import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import type { z } from 'zod';
import type {
  Grievance,
  Prisma,
  Priority,
} from '../../../generated/prisma/client.js';
import type { Actor } from '../../auth/decorators/actor.js';
import { pickDutyOfficer } from '../../case-core/assignment.js';
import {
  notify,
  queueWorkOrder,
  recordHistory,
} from '../../case-core/case-events.js';
import {
  hasNewTargetDate,
  notifyCitizen,
} from '../../case-core/citizen-updates.js';
import { finishDate } from '../../case-core/finish-date.js';
import { ClockService } from '../../clock/services/clock.service.js';
import {
  dueAt,
  findUnanswered,
  type PolicyRules,
} from '../../policy/domain/policy-rules.js';
import { type Answers, awaitReply, policyTerms } from '../domain/case-rules.js';
import { CaseChangesService } from './case-changes.service.js';
import { CaseQueriesService } from './case-queries.service.js';

type Tx = Prisma.TransactionClient;

@Injectable()
export class CaseReviewService {
  constructor(
    private readonly changes: CaseChangesService,
    private readonly queries: CaseQueriesService,
    private readonly clock: ClockService,
  ) {}

  /** Confirms the case for work, and corrects its category or priority if needed. */
  async review(
    actor: Actor,
    id: string,
    { categoryId, priority, note }: z.output<typeof reviewCaseSchema>,
  ): Promise<CaseDetail> {
    await this.changes.asLead(actor, id, async (tx, rules, item) => {
      const now = this.clock.now();
      const corrected =
        categoryId && categoryId !== item.categoryId ? categoryId : null;
      const correction = corrected
        ? await this.recategorize(tx, rules, item, corrected, now)
        : {};
      const updated = await tx.grievance.update({
        where: { id },
        data: {
          ...(item.status === 'HUMAN_REVIEW' && { status: 'ASSIGNED' }),
          ...(priority && { priority }),
          ...correction,
        },
      });
      if (priority) await this.prioritize(tx, id, priority);
      const entry = await recordHistory(
        tx,
        updated,
        now,
        updated.departmentId === item.departmentId ? 'REVIEWED' : 'MOVED',
        corrected
          ? `Category ${item.categoryId} corrected to ${corrected}. ${note}`
          : `Reviewed. ${note}`,
      );
      // The message about a move names the new date too.
      if (updated.departmentId !== item.departmentId) {
        await notifyCitizen(tx, id, 'case.moved', entry.id);
      } else {
        if (updated.status !== item.status) {
          await notifyCitizen(tx, id, 'case.reviewed', entry.id);
        }
        if (hasNewTargetDate(item, updated)) {
          await notifyCitizen(tx, id, 'case.deadline', entry.id);
        }
      }
      if (corrected && updated.missingDetails.length > 0) {
        await notifyCitizen(
          tx,
          id,
          'details.requested',
          `review:${id}:${now.toISOString()}`,
          { fields: updated.missingDetails },
        );
      }
      await this.changes.audit(tx, actor, 'CASE_REVIEWED', id, {
        categoryId: updated.categoryId,
        priority: priority ?? null,
      });
    });
    return this.queries.getAfterStaffChange(actor, id);
  }

  /** Departments that share a case agree on the priority of each task themselves. */
  private async prioritize(tx: Tx, grievanceId: string, priority: Priority) {
    await tx.departmentTask.updateMany({
      where: { grievanceId, primary: true, grievance: { plan: null } },
      data: { priority },
    });
  }

  /** Moves the lead task to the right department and returns the matching case fields. */
  private async recategorize(
    tx: Tx,
    rules: PolicyRules,
    item: Grievance,
    categoryId: string,
    now: Date,
  ): Promise<Prisma.GrievanceUncheckedUpdateInput> {
    const policy = rules.find(categoryId, item.taluka);
    if (!policy) {
      throw new BadRequestException('Category not in the active policy');
    }
    const task = await tx.departmentTask.findFirstOrThrow({
      where: { grievanceId: item.id, primary: true },
    });
    if (task.status !== 'PENDING' || task.heldAt) {
      throw new ConflictException('Work already started on this category');
    }
    const { departmentId, slaDays } = policy;
    const assigneeId = await pickDutyOfficer(tx, departmentId);
    const deadline = dueAt(item.submittedAt!, slaDays);
    await tx.departmentTask.update({
      where: { id: task.id },
      data: {
        departmentId,
        assigneeId,
        categoryId,
        slaDays,
        title: policy.category.subcategory,
        dueAt: deadline,
      },
    });
    await tx.transferRequest.updateMany({
      where: { taskId: task.id, status: 'PENDING' },
      data: {
        status: 'REJECTED',
        reviewNote: 'The category was corrected',
        reviewedAt: now,
      },
    });
    const key = `review:${task.id}:${now.toISOString()}`;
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
    return {
      departmentId,
      assigneeId,
      categoryId,
      ...policyTerms(rules, policy, item.submittedAt!),
      dueAt: await finishDate(tx, item.id, deadline),
      ...awaitReply(
        findUnanswered(policy.questions, item.answers as Answers),
        now,
      ),
      // Correcting a category never removes protection from a case.
      sensitive: item.sensitive || policy.category.sensitive,
      identityHiding: item.identityHiding || policy.category.identityHiding,
      reviewRequired: item.reviewRequired || policy.reviewRequired,
    };
  }

  async publishUpdate(
    actor: Actor,
    id: string,
    update: string,
  ): Promise<CaseDetail> {
    await this.changes.asLead(actor, id, async (tx, _rules, item) => {
      const now = this.clock.now();
      const entry = await recordHistory(
        tx,
        item,
        now,
        'PUBLIC_UPDATE',
        'Public update.',
        { publicUpdate: update },
      );
      await notifyCitizen(tx, id, 'case.progress', entry.id);
      await this.changes.audit(tx, actor, 'PUBLIC_UPDATE', id);
    });
    return this.queries.getAfterStaffChange(actor, id);
  }
}
