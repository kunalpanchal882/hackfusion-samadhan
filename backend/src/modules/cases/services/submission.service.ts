import type { CaseDetail } from '@hackfusion/shared';
import {
  ConflictException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import {
  MAX_UNVERIFIED_PER_DAY,
  SILENT_REASON,
  VERY_URGENT,
} from '../../../constants/cases.js';
import type {
  CommunicationChannel,
  Grievance,
  Prisma,
} from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Actor } from '../../auth/decorators/actor.js';
import { pickDutyOfficer, urgentStaff } from '../../case-core/assignment.js';
import {
  queueTriage,
  notify,
  recordHistory,
} from '../../case-core/case-events.js';
import { isFinished } from '../../case-core/case-status.js';
import { ClockService } from '../../clock/services/clock.service.js';
import {
  findUnanswered,
  indiaDate,
  type PolicyRules,
} from '../../policy/domain/policy-rules.js';
import { TaskPlanningService } from '../../tasks/services/task-planning.service.js';
import type { Viewer } from '../decorators/viewer.js';
import {
  type Answers,
  awaitReply,
  mergeAnswers,
  missingBasics,
  policyTerms,
} from '../domain/case-rules.js';
import { CaseChangesService } from './case-changes.service.js';
import { CaseQueriesService } from './case-queries.service.js';

const DAY_MS = 24 * 3_600_000;

@Injectable()
export class SubmissionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly planning: TaskPlanningService,
    private readonly changes: CaseChangesService,
    private readonly queries: CaseQueriesService,
    private readonly clock: ClockService,
  ) {}

  /**
   * The citizen's explicit confirmation of the version they reviewed. A repeat returns the same
   * case and reference number.
   */
  async submit(
    actor: Actor,
    id: string,
    draftVersion: number,
    source: CommunicationChannel = 'WEB',
  ): Promise<CaseDetail> {
    return this.register({ actor }, id, draftVersion, source, null);
  }

  /**
   * The same confirmation from someone whose phone is not checked yet. Only for danger to people.
   * The number is kept beside the case and opens no account: whoever has the conversation gets the
   * case once they enter the code.
   */
  async submitUrgent(
    viewer: Viewer,
    id: string,
    draftVersion: number,
    source: CommunicationChannel,
    phone: string | null,
  ): Promise<CaseDetail> {
    return this.register(viewer, id, draftVersion, source, phone);
  }

  /** Keeps what an unchecked person tells us after sending. A checked account always wins. */
  async addContact(
    conversationId: string,
    contact: { name?: string; phone?: string },
  ): Promise<void> {
    await this.prisma.grievanceIdentity.updateMany({
      where: {
        conversationId,
        conversation: { citizenId: null },
        grievance: { submittedAt: { not: null } },
      },
      data: {
        ...(contact.name && { contactName: contact.name }),
        ...(contact.phone && { contactPhone: contact.phone }),
      },
    });
  }

  private async register(
    viewer: Viewer,
    id: string,
    draftVersion: number,
    source: CommunicationChannel,
    phone: string | null,
  ): Promise<CaseDetail> {
    const actor = viewer.actor ?? null;
    await this.changes.asOwner(viewer, id, async (tx, rules, item) => {
      if (item.submittedAt) return;
      const { policy, missingDetails, veryUrgent } = checkDraft(
        rules,
        item,
        draftVersion,
      );
      const now = this.clock.now();
      if (!actor) await this.acceptGuest(tx, id, veryUrgent, phone, now);
      const [{ value }] = await tx.$queryRaw<
        { value: bigint }[]
      >`SELECT nextval('grievance_reference_seq') AS value`;
      const reference = `SAM-${indiaDate(now).slice(0, 4)}-${String(value).padStart(6, '0')}`;
      const submitted = await tx.grievance.update({
        where: { id },
        data: {
          reference,
          source,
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
          // Clears the alert about an unsent draft.
          attentionFlaggedAt: null,
          attentionReason: null,
        },
      });
      await this.planning.openPrimaryTask(tx, id);
      await queueTriage(tx, id);
      await recordHistory(
        tx,
        submitted,
        now,
        'REGISTERED',
        'Submitted by the citizen.',
      );
      if (actor) await this.tellCitizen(tx, actor, id, missingDetails);
      if (veryUrgent) {
        await notify(tx, await urgentStaff(tx, policy.departmentId), {
          topic: 'case.very-urgent',
          key: id,
          grievanceId: id,
        });
      }
      await this.changes.audit(tx, actor, 'CASE_SUBMITTED', id, {
        draftVersion,
      });
    });
    return this.queries.get(viewer, id);
  }

  private async acceptGuest(
    tx: Prisma.TransactionClient,
    id: string,
    veryUrgent: boolean,
    phone: string | null,
    now: Date,
  ) {
    if (!veryUrgent) throw new ForbiddenException('Verify your phone first');
    if (!phone) return;
    const sent = await tx.grievanceIdentity.count({
      where: {
        contactPhone: phone,
        conversation: { citizenId: null },
        grievance: { submittedAt: { gt: new Date(now.getTime() - DAY_MS) } },
      },
    });
    if (sent >= MAX_UNVERIFIED_PER_DAY) {
      throw new ForbiddenException('Verify your phone to send more');
    }
    await tx.grievanceIdentity.update({
      where: { grievanceId: id },
      data: { contactPhone: phone },
    });
  }

  private async tellCitizen(
    tx: Prisma.TransactionClient,
    actor: Actor,
    id: string,
    missingDetails: string[],
  ) {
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
  }

  /** Adds requested details to a submitted case without restarting it. */
  async giveAnswers(
    actor: Actor,
    id: string,
    answers: Answers,
  ): Promise<CaseDetail> {
    const viewer = { actor };
    await this.changes.asOwner(viewer, id, async (tx, rules, item) => {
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
      await recordHistory(
        tx,
        item,
        now,
        'DETAILS_ADDED',
        'The citizen added details.',
      );
      if (item.assigneeId) {
        await notify(tx, [item.assigneeId], {
          topic: 'details.received',
          key: `${id}:${now.toISOString()}`,
          grievanceId: id,
        });
      }
    });
    return this.queries.get(viewer, id);
  }
}

/** Everything a draft needs before it can be sent, whoever sends it. */
function checkDraft(rules: PolicyRules, item: Grievance, draftVersion: number) {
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
  const veryUrgent = policy.category.defaultPriority === VERY_URGENT;
  if (missingDetails.length > 0 && !veryUrgent) {
    throw new ConflictException(
      `Answer these questions first: ${missingDetails.join(', ')}`,
    );
  }
  return { policy, missingDetails, veryUrgent };
}
