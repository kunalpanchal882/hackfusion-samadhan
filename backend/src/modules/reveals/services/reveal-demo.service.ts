import type { CaseReveal, DemoReveal } from '@hackfusion/shared';
import {
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ENV } from '../../../config/config.module.js';
import type { Env } from '../../../config/env.js';
import { DEMO_VOTE_REASON } from '../../../constants/reveals.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Actor } from '../../auth/decorators/actor.js';
import { recordAudit } from '../../case-core/case-events.js';
import { lockCase } from '../../case-core/case-lock.js';
import { ClockService } from '../../clock/services/clock.service.js';
import { splitVotes } from '../domain/split-votes.js';
import {
  forVoter,
  toCaseReveal,
  toRevealToVote,
  withVotes,
} from '../mappers/reveal.mapper.js';
import { RevealClosingService } from './reveal-closing.service.js';
import { findVoters } from './reveal-voters.js';

/** Fills in the votes of many supervisors at once. Refused unless this server runs a demo. */
@Injectable()
export class RevealDemoService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: ClockService,
    private readonly closing: RevealClosingService,
    @Inject(ENV) private readonly env: Env,
  ) {}

  async listOpen(): Promise<DemoReveal[]> {
    this.requireDemo();
    const items = await this.prisma.revealRequest.findMany({
      where: { status: 'OPEN', endsAt: { gt: this.clock.now() } },
      select: { ...forVoter, grievanceId: true },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
    return Promise.all(
      items.map(async (item) => ({
        ...toRevealToVote(item),
        waiting: (await this.findWaiting(this.prisma, item)).length,
      })),
    );
  }

  /** Votes already cast stay as they are. */
  async castAll(
    actor: Actor,
    id: string,
    approvePercent: number,
  ): Promise<CaseReveal> {
    this.requireDemo();
    const found = await this.prisma.revealRequest.findUnique({ where: { id } });
    if (!found) throw new NotFoundException('Vote not found');
    const { grievanceId } = found;
    return this.prisma.$transaction(async (tx) => {
      await lockCase(tx, grievanceId);
      const item = await tx.revealRequest.findUniqueOrThrow({ where: { id } });
      const now = this.clock.now();
      if (item.status !== 'OPEN' || item.endsAt <= now) {
        throw new ConflictException('This vote is over');
      }
      const waiting = await this.findWaiting(tx, item);
      if (waiting.length === 0) {
        throw new ConflictException('Nobody is left to vote');
      }
      const { approvals } = splitVotes(waiting.length, approvePercent);
      await tx.revealVote.createMany({
        data: waiting.map((voterId, index) => ({
          requestId: id,
          voterId,
          approve: index < approvals,
          reason: DEMO_VOTE_REASON,
          createdAt: now,
        })),
      });
      await recordAudit(tx, {
        actor,
        action: 'NAME_REVEAL_DEMO_VOTES',
        entityType: 'Grievance',
        entityId: grievanceId,
        grievanceId,
        metadata: { requestId: id, approvePercent, votes: waiting.length },
        now,
      });
      await this.closing.settle(tx, id);
      return toCaseReveal(
        await tx.revealRequest.findUniqueOrThrow({
          where: { id },
          include: withVotes,
        }),
      );
    });
  }

  private requireDemo() {
    if (!this.env.DEMO_CLOCK) {
      throw new ForbiddenException('Set DEMO_CLOCK=true to use demo votes');
    }
  }

  /** In a fixed order. Supervisors of departments on the case are never among them. */
  private async findWaiting(
    tx: Prisma.TransactionClient,
    { id, grievanceId }: { id: string; grievanceId: string },
  ): Promise<string[]> {
    const voters = await findVoters(tx, grievanceId);
    const votes = await tx.revealVote.findMany({
      where: { requestId: id },
      select: { voterId: true },
    });
    const voted = new Set(votes.map(({ voterId }) => voterId));
    return voters.filter((voter) => !voted.has(voter));
  }
}
