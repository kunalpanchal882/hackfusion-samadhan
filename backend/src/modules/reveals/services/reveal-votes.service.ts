import type { RevealToVote } from '@hackfusion/shared';
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Actor } from '../../auth/decorators/actor.js';
import { recordAudit } from '../../case-core/case-events.js';
import { lockCase } from '../../case-core/case-lock.js';
import { ClockService } from '../../clock/services/clock.service.js';
import { forVoter, toRevealToVote } from '../mappers/reveal.mapper.js';
import { RevealClosingService } from './reveal-closing.service.js';
import { votableCases } from './reveal-voters.js';

/** For supervisors of departments that do not work on the case. */
@Injectable()
export class RevealVotesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: ClockService,
    private readonly closing: RevealClosingService,
  ) {}

  async listOpen(actor: Actor): Promise<RevealToVote[]> {
    const items = await this.prisma.revealRequest.findMany({
      where: {
        status: 'OPEN',
        endsAt: { gt: this.clock.now() },
        grievance: votableCases(actor),
        votes: { none: { voterId: actor.userId } },
      },
      select: forVoter,
      orderBy: { endsAt: 'asc' },
      take: 50,
    });
    return items.map(toRevealToVote);
  }

  async cast(
    actor: Actor,
    id: string,
    vote: { approve: boolean; reason: string },
  ): Promise<void> {
    const where = { id, grievance: votableCases(actor) };
    const found = await this.prisma.revealRequest.findFirst({ where });
    if (!found) throw new NotFoundException('Vote not found');
    const { grievanceId } = found;
    await this.prisma.$transaction(async (tx) => {
      await lockCase(tx, grievanceId);
      // Reload after locking: the department may have joined the case, or the vote ended.
      const item = await tx.revealRequest.findFirst({
        where,
        include: { votes: { where: { voterId: actor.userId } } },
      });
      if (!item) throw new NotFoundException('Vote not found');
      if (item.votes.length > 0) {
        throw new ConflictException('You have already voted');
      }
      const now = this.clock.now();
      if (item.status !== 'OPEN' || item.endsAt <= now) {
        throw new ConflictException('This vote is over');
      }
      await tx.revealVote.create({
        data: { requestId: id, voterId: actor.userId, ...vote, createdAt: now },
      });
      await recordAudit(tx, {
        actor,
        action: 'NAME_REVEAL_VOTED',
        entityType: 'Grievance',
        entityId: grievanceId,
        grievanceId,
        metadata: { requestId: id },
        now,
      });
      await this.closing.settle(tx, id);
    });
  }
}
