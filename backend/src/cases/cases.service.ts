import type {
  CaseDetail,
  CaseSummary,
  createDraftSchema,
  DraftFields,
  listCasesSchema,
  Page,
  respondToResolutionSchema,
  reviewCaseSchema,
  TimelineEntry,
} from '@hackfusion/shared';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { z } from 'zod';
import type { Actor } from '../auth/actor.js';
import { ClockService } from '../clock/clock.service.js';
import { isPrismaError } from '../common/errors.js';
import type { Grievance, Prisma } from '../generated/prisma/client.js';
import {
  dueAt,
  type EffectivePolicy,
  findUnanswered,
  indiaDate,
  type PolicyRules,
} from '../policy/policy-rules.js';
import { PolicyService } from '../policy/policy.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  citizenOf,
  isFinished,
  lockCase,
  notify,
  pickDutyOfficer,
  queueWorkOrder,
  recordHistory,
} from '../tasks/case-support.js';
import { isSettled, TasksService } from '../tasks/tasks.service.js';
import {
  type Answers,
  detailInclude,
  missingBasics,
  summaryInclude,
  toDetail,
  toSummary,
} from './case-view.js';
import { EscalationService } from './escalation.service.js';
import { conversationScope, type Viewer, visibleCases } from './viewer.js';

type Tx = Prisma.TransactionClient;

const FILTERS: Record<
  z.output<typeof listCasesSchema>['filter'],
  Prisma.GrievanceWhereInput
> = {
  all: { status: { not: 'CANCELLED' } },
  drafts: { status: 'DRAFT' },
  open: { status: { notIn: ['DRAFT', 'RESOLVED', 'CLOSED', 'CANCELLED'] } },
  resolved: { status: 'RESOLVED' },
  closed: { status: 'CLOSED' },
};

@Injectable()
export class CasesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly policy: PolicyService,
    private readonly tasks: TasksService,
    private readonly escalation: EscalationService,
    private readonly clock: ClockService,
  ) {}

  async list(
    actor: Actor,
    { filter, cursor, limit }: z.output<typeof listCasesSchema>,
  ): Promise<Page<CaseSummary>> {
    const items = await this.prisma.grievance.findMany({
      where: { AND: [visibleCases({ actor }), FILTERS[filter]] },
      include: summaryInclude,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: limit + 1,
      ...(cursor && { cursor: { id: cursor }, skip: 1 }),
    });
    const page = items.slice(0, limit);
    return {
      items: page.map((item) => toSummary(item, this.clock.now())),
      nextCursor: items.length > limit ? page[page.length - 1].id : null,
    };
  }

  async get(viewer: Viewer, id: string): Promise<CaseDetail> {
    const [item, rules] = await Promise.all([
      this.prisma.grievance.findFirst({
        where: { AND: [{ id }, visibleCases(viewer)] },
        include: detailInclude,
      }),
      this.policy.activeRules(),
    ]);
    if (!item) throw new NotFoundException('Case not found');
    return toDetail(item, rules, isStaff(viewer), this.clock.now());
  }

  async timeline(viewer: Viewer, id: string): Promise<TimelineEntry[]> {
    await this.assertVisible(viewer, id);
    const entries = await this.prisma.grievanceHistory.findMany({
      where: { grievanceId: id },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      include: { department: { select: { id: true, name: true } } },
    });
    return entries.map((entry) => ({
      at: entry.createdAt.toISOString(),
      status: entry.status,
      department: entry.department,
      dueAt: entry.dueAt?.toISOString() ?? null,
      escalationLevel: entry.escalationLevel,
      publicUpdate: entry.publicUpdate,
      reason: isStaff(viewer) ? entry.reason : null,
    }));
  }

  /** Repeating a `clientSubmissionId` returns the existing case, so a retry is always safe. */
  async createDraft(
    viewer: Viewer,
    input: z.output<typeof createDraftSchema>,
  ): Promise<CaseDetail> {
    if (isStaff(viewer)) {
      throw new ForbiddenException('Staff cannot start a complaint');
    }
    const { clientSubmissionId, conversationId, language, ...fields } = input;
    const existing = await this.findRetry(viewer, clientSubmissionId);
    if (existing) return this.get(viewer, existing);

    if (!conversationId && !viewer.actor) {
      throw new BadRequestException('Start a conversation first');
    }
    if (conversationId) {
      const own = await this.prisma.conversation.findFirst({
        where: { id: conversationId, ...conversationScope(viewer) },
        select: { id: true },
      });
      if (!own) throw new NotFoundException('Conversation not found');
    }
    try {
      const id = await this.prisma.$transaction(async (tx) => {
        const rules = await this.policy.activeRules(tx);
        const data = await this.draftData(tx, rules, fields, {
          categoryId: null,
          taluka: null,
          answers: {},
        });
        const created = await tx.grievance.create({
          data: {
            ...data,
            clientSubmissionId,
            language,
            identity: {
              create: {
                conversation: conversationId
                  ? { connect: { id: conversationId } }
                  : { create: { citizenId: viewer.actor!.userId, language } },
              },
            },
          },
        });
        return created.id;
      });
      return await this.get(viewer, id);
    } catch (error) {
      // Another attempt from the same device won the race.
      if (!isPrismaError(error, 'P2002')) throw error;
      const winner = await this.findRetry(viewer, clientSubmissionId);
      if (!winner) throw error;
      return this.get(viewer, winner);
    }
  }

  async updateDraft(
    viewer: Viewer,
    id: string,
    fields: DraftFields,
  ): Promise<CaseDetail> {
    await this.changeOwn(viewer, id, async (tx, rules, item) => {
      if (item.status !== 'DRAFT') {
        throw new ConflictException('This complaint was already submitted');
      }
      const data = await this.draftData(tx, rules, fields, item);
      await tx.grievance.update({
        where: { id },
        data: { ...data, draftVersion: { increment: 1 } },
      });
    });
    return this.get(viewer, id);
  }

  async cancelDraft(viewer: Viewer, id: string): Promise<CaseDetail> {
    await this.changeOwn(viewer, id, async (tx, _rules, item) => {
      if (item.status === 'CANCELLED') return;
      if (item.status !== 'DRAFT') {
        throw new ConflictException(
          'A submitted complaint cannot be cancelled',
        );
      }
      await tx.grievance.update({
        where: { id },
        data: { status: 'CANCELLED', replyRequestedAt: null },
      });
    });
    return this.get(viewer, id);
  }

  /**
   * The citizen's explicit confirmation of the version they reviewed. A repeat returns the same
   * case and reference number.
   */
  async submit(
    actor: Actor,
    id: string,
    draftVersion: number,
  ): Promise<CaseDetail> {
    const viewer = { actor };
    await this.changeOwn(viewer, id, async (tx, rules, item) => {
      if (item.submittedAt) return;
      if (item.status !== 'DRAFT') {
        throw new ConflictException('This draft was cancelled');
      }
      if (item.draftVersion !== draftVersion) {
        throw new ConflictException(
          'The draft changed after you reviewed it. Review it again.',
        );
      }
      const basics = missingBasics(item);
      if (basics.length > 0) {
        throw new ConflictException(`Still needed: ${basics.join(', ')}`);
      }
      const policy = rules.find(item.categoryId!, item.taluka);
      if (!policy) {
        throw new ConflictException('Choose a category from the current list');
      }
      const missingDetails = findUnanswered(
        policy.questions,
        item.answers as Answers,
      );
      // Ask first for ordinary cases. An urgent one goes through and is followed up.
      const urgent =
        policy.identityProtected ||
        policy.category.defaultPriority === 'CRITICAL';
      if (missingDetails.length > 0 && !urgent) {
        throw new ConflictException(
          `Answer these questions first: ${missingDetails.join(', ')}`,
        );
      }

      const now = this.clock.now();
      const [{ value }] = await tx.$queryRaw<
        { value: bigint }[]
      >`SELECT nextval('grievance_reference_seq') AS value`;
      const reference = `SAM-${indiaDate(now).slice(0, 4)}-${String(value).padStart(6, '0')}`;
      const submitted = await tx.grievance.update({
        where: { id },
        data: {
          reference,
          status: policy.reviewRequired ? 'HUMAN_REVIEW' : 'ASSIGNED',
          confirmedAt: now,
          submittedAt: now,
          priority: policy.category.defaultPriority,
          departmentId: policy.departmentId,
          assigneeId: await pickDutyOfficer(tx, policy.departmentId),
          sensitive: policy.category.sensitive,
          identityHiding: policy.category.identityHiding,
          reviewRequired: policy.reviewRequired,
          ...policyTerms(rules, policy, now),
          ...awaitReply(missingDetails, now),
        },
      });
      await this.tasks.openPrimaryTask(tx, id);
      await recordHistory(tx, submitted, now, 'Submitted by the citizen.');
      await notify(tx, [actor.userId], {
        topic: 'case.registered',
        key: id,
        grievanceId: id,
      });
      if (missingDetails.length > 0) {
        await notify(tx, [actor.userId], {
          topic: 'details.requested',
          key: `submission:${id}`,
          grievanceId: id,
          variables: { fields: missingDetails },
        });
      }
      await this.audit(tx, actor, 'CASE_SUBMITTED', id, { draftVersion });
    });
    return this.get(viewer, id);
  }

  /** Adds requested details to a submitted case without restarting it. */
  async giveAnswers(
    actor: Actor,
    id: string,
    answers: Answers,
  ): Promise<CaseDetail> {
    const viewer = { actor };
    await this.changeOwn(viewer, id, async (tx, rules, item) => {
      if (!item.submittedAt || isFinished(item.status)) {
        throw new ConflictException('This case is not waiting for details');
      }
      const questions =
        rules.find(item.categoryId!, item.taluka)?.questions ?? [];
      const merged = mergeAnswers(item.answers as Answers, answers, questions);
      const missingDetails = findUnanswered(questions, merged);
      const now = this.clock.now();
      await tx.grievance.update({
        where: { id },
        data: {
          answers: merged,
          ...awaitReply(missingDetails, now),
          // A person already flagged this silence. The reply settles it.
          ...(missingDetails.length === 0 &&
            item.attentionReason === SILENT_REASON && {
              attentionFlaggedAt: null,
              attentionReason: null,
            }),
        },
      });
      await recordHistory(tx, item, now, 'The citizen added details.');
      if (item.assigneeId) {
        await notify(tx, [item.assigneeId], {
          topic: 'details.received',
          key: `${id}:${now.toISOString()}`,
          grievanceId: id,
        });
      }
    });
    return this.get(viewer, id);
  }

  /** Confirms the case for work, and corrects its category or priority if needed. */
  async review(
    actor: Actor,
    id: string,
    { categoryId, priority, note }: z.output<typeof reviewCaseSchema>,
  ): Promise<CaseDetail> {
    await this.changeAsLead(actor, id, async (tx, rules, item) => {
      const now = this.clock.now();
      const next = categoryId ?? item.categoryId!;
      const policy = rules.find(next, item.taluka);
      if (!policy) {
        throw new BadRequestException('Category not in the active policy');
      }
      const recategorized = next !== item.categoryId;
      let moved: { departmentId: string; assigneeId: string | null } | null =
        null;
      if (recategorized) {
        const task = await tx.departmentTask.findFirstOrThrow({
          where: { grievanceId: id, primary: true },
          include: { category: { select: { subcategory: true } } },
        });
        if (task.status !== 'PENDING' || task.heldAt) {
          throw new ConflictException('Work already started on this category');
        }
        moved = {
          departmentId: policy.departmentId,
          assigneeId: await pickDutyOfficer(tx, policy.departmentId),
        };
        const { subcategory } = await tx.grievanceCategory.findUniqueOrThrow({
          where: { id: next },
        });
        const deadline = dueAt(item.submittedAt!, policy.slaDays);
        await tx.departmentTask.update({
          where: { id: task.id },
          data: {
            ...moved,
            categoryId: next,
            title: subcategory,
            slaDays: policy.slaDays,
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
        await queueWorkOrder(tx, {
          key: `review:${task.id}:${next}:${now.toISOString()}`,
          kind: 'TRANSFER',
          grievanceId: id,
          taskId: task.id,
          departmentId: policy.departmentId,
          dueAt: deadline,
        });
        if (moved.assigneeId) {
          await notify(tx, [moved.assigneeId], {
            topic: 'task.assigned',
            key: `review:${task.id}:${now.toISOString()}`,
            grievanceId: id,
            variables: { taskId: task.id },
          });
        }
      }

      const missingDetails = findUnanswered(
        policy.questions,
        item.answers as Answers,
      );
      const updated = await tx.grievance.update({
        where: { id },
        data: {
          ...(item.status === 'HUMAN_REVIEW' && { status: 'ASSIGNED' }),
          ...(priority && { priority }),
          ...(moved && {
            ...moved,
            categoryId: next,
            ...policyTerms(rules, policy, item.submittedAt!),
            ...awaitReply(missingDetails, now),
            // Correcting a category never removes protection from a case.
            sensitive: item.sensitive || policy.category.sensitive,
            identityHiding:
              item.identityHiding || policy.category.identityHiding,
            reviewRequired: item.reviewRequired || policy.reviewRequired,
          }),
        },
      });
      await recordHistory(
        tx,
        updated,
        now,
        recategorized
          ? `Category ${item.categoryId} corrected to ${next}. ${note}`
          : `Reviewed. ${note}`,
      );
      const citizenId = await citizenOf(tx, id);
      if (recategorized && missingDetails.length > 0 && citizenId) {
        await notify(tx, [citizenId], {
          topic: 'details.requested',
          key: `review:${id}:${now.toISOString()}`,
          grievanceId: id,
          variables: { fields: missingDetails },
        });
      }
      await this.audit(tx, actor, 'CASE_REVIEWED', id, {
        categoryId: next,
        priority: priority ?? null,
      });
    });
    return this.getAfterStaffChange(actor, id);
  }

  async publishUpdate(
    actor: Actor,
    id: string,
    update: string,
  ): Promise<CaseDetail> {
    await this.changeAsLead(actor, id, async (tx, _rules, item) => {
      const now = this.clock.now();
      const entry = await recordHistory(tx, item, now, 'Public update.', {
        publicUpdate: update,
      });
      await this.notifyCitizen(tx, id, 'case.progress', entry.id);
      await this.audit(tx, actor, 'PUBLIC_UPDATE', id);
    });
    return this.getAfterStaffChange(actor, id);
  }

  async resolve(
    actor: Actor,
    id: string,
    description: string,
  ): Promise<CaseDetail> {
    await this.changeAsLead(actor, id, async (tx, _rules, item) => {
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
      await this.notifyCitizen(tx, id, 'case.resolved', resolution.id, {
        resolutionId: resolution.id,
      });
      await this.audit(tx, actor, 'CASE_RESOLVED', id, {
        resolutionId: resolution.id,
      });
    });
    return this.getAfterStaffChange(actor, id);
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
    await this.changeOwn(viewer, id, async (tx, rules, item) => {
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
      await this.audit(tx, actor, `RESOLUTION_${response}`, id, {
        resolutionId,
      });
    });
    return this.get(viewer, id);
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

  private async draftData(
    tx: Tx,
    rules: PolicyRules,
    { answers, ...fields }: DraftFields,
    current: Pick<Grievance, 'categoryId' | 'taluka' | 'answers'>,
  ) {
    const categoryId = fields.categoryId ?? current.categoryId;
    const taluka = fields.taluka ?? current.taluka;
    const policy = categoryId ? rules.find(categoryId, taluka) : null;
    if (fields.categoryId && !policy) {
      throw new BadRequestException('Choose a category from the current list');
    }
    if (
      fields.taluka &&
      !(await tx.department.findFirst({
        where: { jurisdictionMapping: { has: fields.taluka } },
        select: { id: true },
      }))
    ) {
      throw new BadRequestException('This taluka is not in the district');
    }
    const questions = policy?.questions ?? [];
    const merged = mergeAnswers(
      current.answers as Answers,
      answers ?? {},
      questions,
    );
    return {
      ...fields,
      answers: merged,
      policyVersionId: rules.versionId,
      missingDetails: findUnanswered(questions, merged),
      replyRequestedAt: this.clock.now(),
      replyReminders: 0,
    };
  }

  private async findRetry(viewer: Viewer, clientSubmissionId: string) {
    const found = await this.prisma.grievance.findUnique({
      where: { clientSubmissionId },
      select: { id: true },
    });
    if (!found) return null;
    const own = await this.prisma.grievance.findFirst({
      where: { AND: [{ id: found.id }, visibleCases(viewer)] },
      select: { id: true },
    });
    if (!own) throw new ConflictException('Use a new submission ID');
    return own.id;
  }

  /** For the citizen or guest who owns the case. */
  private async changeOwn(
    viewer: Viewer,
    id: string,
    apply: (tx: Tx, rules: PolicyRules, item: Grievance) => Promise<void>,
  ) {
    if (isStaff(viewer)) throw new NotFoundException('Case not found');
    await this.assertVisible(viewer, id);
    await this.change(id, apply);
  }

  /** For the lead department, and for a senior officer on any case. */
  private async changeAsLead(
    actor: Actor,
    id: string,
    apply: (tx: Tx, rules: PolicyRules, item: Grievance) => Promise<void>,
  ) {
    await this.assertVisible({ actor }, id);
    await this.change(id, async (tx, rules, item) => {
      if (
        actor.role !== 'SENIOR_OFFICER' &&
        item.departmentId !== actor.departmentId
      ) {
        throw new ForbiddenException('Another department leads this case');
      }
      if (
        actor.role === 'OFFICER' &&
        item.assigneeId &&
        item.assigneeId !== actor.userId
      ) {
        throw new ForbiddenException('This case is assigned to someone else');
      }
      if (isFinished(item.status)) {
        throw new ConflictException('This case is not open');
      }
      await apply(tx, rules, item);
    });
  }

  private async change(
    id: string,
    apply: (tx: Tx, rules: PolicyRules, item: Grievance) => Promise<void>,
  ) {
    await this.prisma.$transaction(async (tx) => {
      // Same order everywhere: policy lock first, then the case.
      const rules = await this.policy.activeRules(tx);
      await lockCase(tx, id);
      await apply(
        tx,
        rules,
        await tx.grievance.findUniqueOrThrow({ where: { id } }),
      );
    });
  }

  private async assertVisible(viewer: Viewer, id: string) {
    const found = await this.prisma.grievance.findFirst({
      where: { AND: [{ id }, visibleCases(viewer)] },
      select: { id: true },
    });
    if (!found) throw new NotFoundException('Case not found');
  }

  /** A correction can move a case out of the reviewer's department, so skip the scope check. */
  private async getAfterStaffChange(
    actor: Actor,
    id: string,
  ): Promise<CaseDetail> {
    const [item, rules] = await Promise.all([
      this.prisma.grievance.findUniqueOrThrow({
        where: { id },
        include: detailInclude,
      }),
      this.policy.activeRules(),
    ]);
    return toDetail(item, rules, isStaff({ actor }), this.clock.now());
  }

  private async notifyCitizen(
    tx: Tx,
    grievanceId: string,
    topic: string,
    key: string,
    variables?: Prisma.InputJsonObject,
  ) {
    const citizenId = await citizenOf(tx, grievanceId);
    if (citizenId) {
      await notify(tx, [citizenId], { topic, key, grievanceId, variables });
    }
  }

  private audit(
    tx: Tx,
    actor: Actor,
    action: string,
    grievanceId: string,
    metadata: Prisma.InputJsonObject = {},
  ) {
    return tx.auditLog.create({
      data: {
        actor: actor.role === 'CITIZEN' ? 'CITIZEN' : 'HUMAN_OFFICER',
        userId: actor.userId,
        action,
        entityType: 'Grievance',
        entityId: grievanceId,
        grievanceId,
        summary: `${action} by ${actor.role}`,
        metadata,
        createdAt: this.clock.now(),
      },
    });
  }
}

export const SILENT_REASON = 'The citizen has not replied on an urgent case';

const isStaff = (viewer: Viewer) =>
  viewer.actor !== undefined && viewer.actor.role !== 'CITIZEN';

const policyTerms = (
  rules: PolicyRules,
  policy: EffectivePolicy,
  submittedAt: Date,
) => ({
  policyVersionId: rules.versionId,
  slaDays: policy.slaDays,
  dueAt: dueAt(submittedAt, policy.slaDays),
  evidenceMode: policy.category.evidenceMode,
  autoResolutionAllowed: policy.category.autoResolutionAllowed,
});

const awaitReply = (missingDetails: string[], now: Date) => ({
  missingDetails,
  replyRequestedAt: missingDetails.length > 0 ? now : null,
  replyReminders: 0,
});

/** Keeps earlier answers and ignores fields the category does not ask about. */
function mergeAnswers(
  current: Answers,
  incoming: Answers,
  questions: { fieldId: string }[],
): Answers {
  const known = new Set(questions.map((question) => question.fieldId));
  return {
    ...current,
    ...Object.fromEntries(
      Object.entries(incoming).filter(([field]) => known.has(field)),
    ),
  };
}
