import type {
  CaseDetail,
  createDraftSchema,
  DraftFields,
} from '@hackfusion/shared';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { z } from 'zod';
import { isPrismaError } from '../../../common/errors.js';
import type { Grievance, Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { ClockService } from '../../clock/services/clock.service.js';
import {
  findUnanswered,
  type PolicyRules,
} from '../../policy/domain/policy-rules.js';
import { PolicyService } from '../../policy/services/policy.service.js';
import {
  conversationScope,
  isStaff,
  type Viewer,
  visibleCases,
} from '../decorators/viewer.js';
import { type Answers, mergeAnswers } from '../domain/case-rules.js';
import { CaseChangesService } from './case-changes.service.js';
import { CaseQueriesService } from './case-queries.service.js';

type Tx = Prisma.TransactionClient;

@Injectable()
export class DraftsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly policy: PolicyService,
    private readonly changes: CaseChangesService,
    private readonly queries: CaseQueriesService,
    private readonly clock: ClockService,
  ) {}

  /** Repeating a `clientSubmissionId` returns the existing case, so a retry is always safe. */
  async create(
    viewer: Viewer,
    input: z.output<typeof createDraftSchema>,
  ): Promise<CaseDetail> {
    if (isStaff(viewer)) {
      throw new ForbiddenException('Staff cannot start a complaint');
    }
    const { clientSubmissionId, conversationId, language, ...fields } = input;
    const existing = await this.findRetry(viewer, clientSubmissionId);
    if (existing) return this.queries.get(viewer, existing);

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
      return await this.queries.get(viewer, id);
    } catch (error) {
      // Another attempt from the same device won the race.
      if (!isPrismaError(error, 'P2002')) throw error;
      const winner = await this.findRetry(viewer, clientSubmissionId);
      if (!winner) throw error;
      return this.queries.get(viewer, winner);
    }
  }

  async update(
    viewer: Viewer,
    id: string,
    fields: DraftFields,
  ): Promise<CaseDetail> {
    await this.changes.asOwner(viewer, id, async (tx, rules, item) => {
      if (item.status !== 'DRAFT') {
        throw new ConflictException('This complaint was already submitted');
      }
      const data = await this.draftData(tx, rules, fields, item);
      await tx.grievance.update({
        where: { id },
        data: { ...data, draftVersion: { increment: 1 } },
      });
    });
    return this.queries.get(viewer, id);
  }

  async cancel(viewer: Viewer, id: string): Promise<CaseDetail> {
    await this.changes.asOwner(viewer, id, async (tx, _rules, item) => {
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
    return this.queries.get(viewer, id);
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
}
