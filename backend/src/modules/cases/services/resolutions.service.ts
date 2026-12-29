import type { CaseDetail, respondToResolutionSchema } from '@hackfusion/shared';
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { z } from 'zod';
import type { Grievance, Prisma } from '../../../generated/prisma/client.js';
import type { Actor } from '../../auth/decorators/actor.js';
import { notify, recordHistory } from '../../case-core/case-events.js';
import { ClockService } from '../../clock/services/clock.service.js';
import {
  findUnanswered,
  type PolicyRules,
} from '../../policy/domain/policy-rules.js';
import { isSettled } from '../../tasks/domain/task-rules.js';
import { type Answers, awaitReply, policyTerms } from '../domain/case-rules.js';
import { CaseChangesService } from './case-changes.service.js';
import { CaseQueriesService } from './case-queries.service.js';
import { EscalationService } from './escalation.service.js';

type Tx = Prisma.TransactionClient;

@Injectable()
export class ResolutionsService {
  constructor(
    private readonly changes: CaseChangesService,
    private readonly queries: CaseQueriesService,
    private readonly escalation: EscalationService,
    private readonly clock: ClockService,
  ) {}

  async resolve(
    actor: Actor,
    id: string,
    description: string,
  ): Promise<CaseDetail> {
    await this.changes.asLead(actor, id, async (tx, _rules, item) => {
      if (item.status === 'HUMAN_REVIEW') {
        throw new ConflictException('Review this case first');
      }
      const tasks = await tx.departmentTask.findMany({
        where: { grievanceId: id },
        select: { title: true, required: true, status: true },
      });
      const unfinished = tasks.filter((task) => !isSettled(task));
      if (unfinished.length > 0) {
        throw new ConflictException(
          `Finish these tasks first: ${unfinished.map((t) => t.title).join(', ')}`,
        );
      }
      await this.assertEvidence(tx, item);
      const now = this.clock.now();
      const resolution = await tx.resolution.create({
        data: {
          grievanceId: id,
          actor: 'HUMAN_OFFICER',
          officerId: actor.userId,
          description,
          resolvedAt: now,
        },
      });
      const updated = await tx.grievance.update({
        where: { id },
        data: { status: 'RESOLVED', replyRequestedAt: now, replyReminders: 0 },
      });
      await recordHistory(tx, updated, now, 'The department reported a fix.');
      await this.changes.notifyCitizen(tx, id, 'case.resolved', resolution.id, {
        resolutionId: resolution.id,
      });
      await this.changes.audit(tx, actor, 'CASE_RESOLVED', id, {
        resolutionId: resolution.id,
      });
    });
    return this.queries.getAfterStaffChange(actor, id);
  }

  /**
   * Answers a routine case that the policy gate allowed. Checks again under the lock, because a
   * person or a policy update may have changed the case since. The citizen can still dispute it.
   */
  async resolveAutomatically(
    id: string,
    description: string,
    policyStepId: string,
  ): Promise<boolean> {
    let resolved = false;
    await this.changes.bySystem(id, async (tx, rules, item) => {
      const policy = rules.find(item.categoryId!, item.taluka);
      const tasks = await tx.departmentTask.findMany({
        where: { grievanceId: id },
      });
      const untouched =
        item.status === 'ASSIGNED' &&
        !item.reviewRequired &&
        tasks.length === 1 &&
        tasks[0].status === 'PENDING' &&
        !tasks[0].heldAt;
      if (!untouched || !policy || policy.reviewRequired) return;
      const now = this.clock.now();
      await tx.departmentTask.update({
        where: { id: tasks[0].id },
        data: {
          status: 'COMPLETED',
          completedAt: now,
          completionNote: 'Answered automatically under the active policy',
          progressVersion: { increment: 1 },
        },
      });
      const resolution = await tx.resolution.create({
        data: {
          grievanceId: id,
          actor: 'AI_SYSTEM',
          policyStepId,
          description,
          resolvedAt: now,
        },
      });
      const updated = await tx.grievance.update({
        where: { id },
        data: { status: 'RESOLVED', replyRequestedAt: now, replyReminders: 0 },
      });
      await recordHistory(tx, updated, now, 'Answered automatically.');
      await this.changes.notifyCitizen(tx, id, 'case.resolved', resolution.id, {
        resolutionId: resolution.id,
      });
      await tx.auditLog.create({
        data: {
          actor: 'AI_SYSTEM',
          stepId: policyStepId,
          action: 'CASE_RESOLVED',
          entityType: 'Grievance',
          entityId: id,
          grievanceId: id,
          summary: 'Answered a routine case that the policy gate allowed',
          createdAt: now,
        },
      });
      resolved = true;
    });
    return resolved;
  }

  /** Only the citizen can accept or dispute, and each resolution takes one answer. */
  async respond(
    actor: Actor,
    id: string,
    {
      resolutionId,
      response,
      feedback,
    }: z.output<typeof respondToResolutionSchema>,
  ): Promise<CaseDetail> {
    const viewer = { actor };
    await this.changes.asOwner(viewer, id, async (tx, rules, item) => {
      const resolution = await tx.resolution.findFirst({
        where: { id: resolutionId, grievanceId: id },
      });
      if (!resolution) throw new NotFoundException('Resolution not found');
      if (resolution.response === response) return;
      if (resolution.response || item.status !== 'RESOLVED') {
        throw new ConflictException('This resolution was already answered');
      }
      const now = this.clock.now();
      await tx.resolution.update({
        where: { id: resolutionId },
        data: { response, feedback, respondedAt: now },
      });

      if (response === 'CONFIRM') {
        const closed = await tx.grievance.update({
          where: { id },
          data: {
            status: 'CLOSED',
            closedAt: now,
            replyRequestedAt: null,
            escalationDueAt: null,
            attentionFlaggedAt: null,
            attentionReason: null,
          },
        });
        await tx.escalationAlert.updateMany({
          where: { grievanceId: id, resolvedAt: null },
          data: { resolvedAt: now },
        });
        await recordHistory(tx, closed, now, 'The citizen accepted the fix.');
        await notify(tx, [actor.userId], {
          topic: 'case.closed',
          key: resolutionId,
          grievanceId: id,
        });
      } else {
        await this.reopen(tx, rules, item, resolutionId, now);
        await notify(tx, [actor.userId], {
          topic: 'case.reopened',
          key: resolutionId,
          grievanceId: id,
        });
      }
      await this.changes.audit(tx, actor, `RESOLUTION_${response}`, id, {
        resolutionId,
      });
    });
    return this.queries.get(viewer, id);
  }

  private async reopen(
    tx: Tx,
    rules: PolicyRules,
    item: Grievance,
    resolutionId: string,
    now: Date,
  ) {
    // Rules may have changed while the case was resolved, so apply the active version now.
    const policy = rules.find(item.categoryId!, item.taluka);
    const missingDetails = findUnanswered(
      policy?.questions ?? [],
      item.answers as Answers,
    );
    const reopened = await tx.grievance.update({
      where: { id: item.id },
      data: {
        status: 'REOPENED',
        ...(policy && policyTerms(rules, policy, item.submittedAt!)),
        ...awaitReply(missingDetails, now),
      },
    });
    await recordHistory(tx, reopened, now, 'The citizen disputed the fix.');
    // The lead department must act again. The history keeps the earlier completion.
    const primary = await tx.departmentTask.findFirstOrThrow({
      where: { grievanceId: item.id, primary: true },
    });
    await tx.departmentTask.update({
      where: { id: primary.id },
      data: {
        status: 'PENDING',
        startedAt: null,
        completedAt: null,
        progressVersion: { increment: 1 },
      },
    });
    if (reopened.assigneeId) {
      await notify(tx, [reopened.assigneeId], {
        topic: 'case.disputed',
        key: resolutionId,
        grievanceId: item.id,
      });
    }
    await this.escalation.escalate(tx, rules, reopened, {
      trigger: 'CITIZEN_DISPUTE',
      key: `dispute:${resolutionId}`,
      reason: 'The citizen disputed the resolution.',
      now,
    });
  }

  /** After a dispute, only photos taken for the new attempt count. */
  private async assertEvidence(tx: Tx, item: Grievance) {
    if (item.evidenceMode !== 'BEFORE_AFTER') return;
    const last = await tx.resolution.findFirst({
      where: { grievanceId: item.id },
      orderBy: { resolvedAt: 'desc' },
    });
    const photos = await tx.attachment.findMany({
      where: { grievanceId: item.id, mimeType: { startsWith: 'image/' } },
      select: { purpose: true, createdAt: true },
    });
    const before = photos.some((p) => p.purpose === 'BEFORE_RESOLUTION');
    const after = photos.some(
      (p) =>
        p.purpose === 'AFTER_RESOLUTION' &&
        (!last || p.createdAt > last.resolvedAt),
    );
    if (!before || !after) {
      throw new ConflictException(
        `Add ${!before ? 'a "before" photo' : ''}${!before && !after ? ' and ' : ''}${!after ? 'a new "after" photo' : ''} first`,
      );
    }
  }
}
