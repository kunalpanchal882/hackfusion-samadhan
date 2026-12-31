import type { CaseRevealState, RevealedName } from '@hackfusion/shared';
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  MIN_REVEAL_VOTES,
  REVEAL_VOTE_MS,
} from '../../../constants/reveals.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Actor } from '../../auth/decorators/actor.js';
import { assertCaseVisible, caseScope } from '../../case-core/case-access.js';
import { notify, recordAudit } from '../../case-core/case-events.js';
import { lockCase } from '../../case-core/case-lock.js';
import { ClockService } from '../../clock/services/clock.service.js';
import { toCaseReveal, withVotes } from '../mappers/reveal.mapper.js';
import { findCaseSupervisors, findVoters } from './reveal-voters.js';

/** For people who work on a case with a hidden name: ask for the vote, and read its result. */
@Injectable()
export class RevealRequestsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: ClockService,
  ) {}

  async state(actor: Actor, grievanceId: string): Promise<CaseRevealState> {
    await assertCaseVisible(this.prisma, grievanceId, caseScope(actor));
    const { sensitive, identityHiding, revealRequests } =
      await this.prisma.grievance.findUniqueOrThrow({
        where: { id: grievanceId },
        select: {
          sensitive: true,
          identityHiding: true,
          revealRequests: {
            orderBy: { createdAt: 'desc' },
            take: 1,
            include: withVotes,
          },
        },
      });
    const latest = revealRequests[0];
    return {
      latest: latest ? toCaseReveal(latest) : null,
      canRequest:
        actor.role !== 'OFFICER' &&
        (sensitive || identityHiding) &&
        (!latest || latest.status === 'REJECTED'),
      canSeeName:
        actor.role === 'SENIOR_OFFICER' && latest?.status === 'APPROVED',
    };
  }

  async request(
    actor: Actor,
    grievanceId: string,
    reason: string,
  ): Promise<CaseRevealState> {
    await assertCaseVisible(this.prisma, grievanceId, caseScope(actor));
    await this.prisma.$transaction(async (tx) => {
      await lockCase(tx, grievanceId);
      const item = await tx.grievance.findUniqueOrThrow({
        where: { id: grievanceId },
        select: { sensitive: true, identityHiding: true },
      });
      if (!item.sensitive && !item.identityHiding) {
        throw new ConflictException('The name on this case is not hidden');
      }
      const current = await tx.revealRequest.findFirst({
        where: { grievanceId, status: { not: 'REJECTED' } },
      });
      if (current) {
        throw new ConflictException('There is already a vote on this case');
      }
      const voters = await findVoters(tx, grievanceId);
      if (voters.length < MIN_REVEAL_VOTES) {
        throw new ConflictException(
          `At least ${MIN_REVEAL_VOTES} supervisors of other departments are needed to vote`,
        );
      }
      const now = this.clock.now();
      const { id } = await tx.revealRequest.create({
        data: {
          grievanceId,
          requestedById: actor.userId,
          reason,
          createdAt: now,
          endsAt: new Date(now.getTime() + REVEAL_VOTE_MS),
        },
      });
      // Without the case, because voters may not open it.
      await notify(tx, voters, { topic: 'reveal.vote-needed', key: id });
      const onCase = await findCaseSupervisors(tx, grievanceId);
      await notify(
        tx,
        onCase.filter((userId) => userId !== actor.userId),
        { topic: 'reveal.vote-started', key: id, grievanceId },
      );
      await recordAudit(tx, {
        actor,
        action: 'NAME_REVEAL_REQUESTED',
        entityType: 'Grievance',
        entityId: grievanceId,
        grievanceId,
        metadata: { requestId: id },
        now,
      });
    });
    return this.state(actor, grievanceId);
  }

  /** Every look at the name is recorded, together with who looked. */
  async showName(actor: Actor, grievanceId: string): Promise<RevealedName> {
    return this.prisma.$transaction(async (tx) => {
      const approved = await tx.revealRequest.findFirst({
        where: {
          grievanceId,
          status: 'APPROVED',
          grievance: caseScope(actor),
        },
        select: {
          grievance: {
            select: {
              identity: {
                select: {
                  contactName: true,
                  conversation: {
                    select: { citizen: { select: { name: true } } },
                  },
                },
              },
            },
          },
        },
      });
      if (!approved) throw new NotFoundException('The name is hidden');
      await recordAudit(tx, {
        actor,
        action: 'NAME_VIEWED',
        entityType: 'Grievance',
        entityId: grievanceId,
        grievanceId,
        now: this.clock.now(),
      });
      const { identity } = approved.grievance;
      return {
        name:
          identity?.conversation.citizen?.name ?? identity?.contactName ?? null,
      };
    });
  }
}
