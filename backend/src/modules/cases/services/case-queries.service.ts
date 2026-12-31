import type {
  CaseDetail,
  CurrentConversation,
  CaseSummary,
  listCasesSchema,
  OpenConversation,
  Page,
  TimelineEntry,
} from '@hackfusion/shared';
import { Injectable, NotFoundException } from '@nestjs/common';
import type { z } from 'zod';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Actor } from '../../auth/decorators/actor.js';
import { assertCaseVisible, wordsScope } from '../../case-core/case-access.js';
import { ClockService } from '../../clock/services/clock.service.js';
import { PolicyService } from '../../policy/services/policy.service.js';
import { isStaff, type Viewer, visibleCases } from '../decorators/viewer.js';
import { isSamePlace } from '../../../common/place.js';
import { matching } from '../domain/case-search.js';
import { ConversationsService } from './conversations.service.js';
import {
  detailInclude,
  summaryInclude,
  toDetail,
  toOversight,
  toSummary,
} from '../mappers/case.mapper.js';
import { timelineInclude, toTimeline } from '../mappers/timeline.mapper.js';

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

/** Changes that mean nothing to the citizen. What follows from them has its own entry. */
const INTERNAL_EVENTS = [
  'CHECKED',
  'RULES_CHANGED',
  'FLAGGED',
  'ORDER_SETTLED',
] as const;

@Injectable()
export class CaseQueriesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly policy: PolicyService,
    private readonly conversations: ConversationsService,
    private readonly clock: ClockService,
  ) {}

  async list(
    actor: Actor,
    {
      filter,
      taluka,
      locality,
      search,
      cursor,
      limit,
    }: z.output<typeof listCasesSchema>,
  ): Promise<Page<CaseSummary>> {
    const items = await this.prisma.grievance.findMany({
      where: {
        AND: [
          visibleCases({ actor }),
          FILTERS[filter],
          { taluka },
          search ? matching(search) : {},
          locality ? { locality: { in: await this.spellings(locality) } } : {},
        ],
      },
      include: summaryInclude,
      // Staff work by deadline. Citizens look for what they sent last.
      orderBy:
        filter === 'open' && isStaff({ actor })
          ? [{ dueAt: { sort: 'asc', nulls: 'last' } }, { id: 'asc' }]
          : [{ createdAt: 'desc' }, { id: 'desc' }],
      take: limit + 1,
      ...(cursor && { cursor: { id: cursor }, skip: 1 }),
    });
    const page = items.slice(0, limit);
    return {
      items: page.map((item) =>
        toSummary(item, isStaff({ actor }), this.clock.now()),
      ),
      nextCursor: items.length > limit ? page[page.length - 1].id : null,
    };
  }

  /** People write one place in different ways and scripts. */
  private async spellings(locality: string): Promise<string[]> {
    const known = await this.prisma.grievance.findMany({
      where: { locality: { not: null }, submittedAt: { not: null } },
      distinct: ['locality'],
      select: { locality: true },
    });
    return known.flatMap((item) =>
      item.locality && isSamePlace(item.locality, locality)
        ? item.locality
        : [],
    );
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
    const detail = toDetail(item, rules, isStaff(viewer), this.clock.now());
    return viewer.actor?.role === 'ADMIN' ? toOversight(detail) : detail;
  }

  async openConversation(
    viewer: Viewer,
    which: OpenConversation,
  ): Promise<CurrentConversation> {
    const conversation =
      which.id || which.caseId
        ? await this.conversations.find(viewer, which)
        : await this.conversations.current(viewer);
    if (!conversation) {
      return { conversation: null, messages: [], draft: null, finished: false };
    }
    const { id } = conversation;
    const [messages, draft, complaints] = await Promise.all([
      this.conversations.messages(viewer, id),
      this.findDraft(viewer, id),
      this.prisma.grievanceIdentity.count({ where: { conversationId: id } }),
    ]);
    const finished = !draft && complaints > 0;
    return { conversation, messages, draft, finished };
  }

  /** The unsent complaint of a conversation. There is at most one being worked on. */
  async findDraft(
    viewer: Viewer,
    conversationId: string,
  ): Promise<CaseDetail | null> {
    const draft = await this.prisma.grievance.findFirst({
      where: {
        AND: [
          { status: 'DRAFT', identity: { conversationId } },
          visibleCases(viewer),
        ],
      },
      orderBy: { createdAt: 'desc' },
      select: { id: true },
    });
    return draft && this.get(viewer, draft.id);
  }

  async timeline(viewer: Viewer, id: string): Promise<TimelineEntry[]> {
    await assertCaseVisible(this.prisma, id, visibleCases(viewer));
    const [entries, escalations, words] = await Promise.all([
      this.prisma.grievanceHistory.findMany({
        where: {
          grievanceId: id,
          ...(!isStaff(viewer) && { event: { notIn: [...INTERNAL_EVENTS] } }),
        },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        include: timelineInclude,
      }),
      this.prisma.escalation.findMany({
        where: { grievanceId: id },
        select: { trigger: true, createdAt: true },
      }),
      viewer.actor
        ? this.prisma.grievance.count({
            where: { AND: [{ id }, wordsScope(viewer.actor)] },
          })
        : 1,
    ]);
    const timeline = toTimeline(entries, escalations, isStaff(viewer));
    return words
      ? timeline
      : timeline.map((entry) => ({
          ...entry,
          publicUpdate: null,
          reason: null,
        }));
  }

  /** A correction can move a case out of the reviewer's department, so skip the scope check. */
  async getAfterStaffChange(actor: Actor, id: string): Promise<CaseDetail> {
    const [item, rules] = await Promise.all([
      this.prisma.grievance.findUniqueOrThrow({
        where: { id },
        include: detailInclude,
      }),
      this.policy.activeRules(),
    ]);
    return toDetail(item, rules, isStaff({ actor }), this.clock.now());
  }
}
