import { Injectable, Logger } from '@nestjs/common';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { activeStaff } from '../../case-core/assignment.js';
import { notify } from '../../case-core/case-events.js';
import { lockCase } from '../../case-core/case-lock.js';
import { notifyCitizen } from '../../case-core/citizen-updates.js';
import { ClockService } from '../../clock/services/clock.service.js';
import { voteResult } from '../domain/vote-result.js';
import { findVoters } from './reveal-voters.js';

type Tx = Prisma.TransactionClient;

/** Ends votes, either early when the result is certain or when the time is over. */
@Injectable()
export class RevealClosingService {
  private readonly logger = new Logger(RevealClosingService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: ClockService,
  ) {}

  /** Safe to run any number of times. */
  async closeEnded(): Promise<number> {
    const ended = await this.prisma.revealRequest.findMany({
      where: { status: 'OPEN', endsAt: { lte: this.clock.now() } },
      select: { id: true, grievanceId: true },
    });
    let closed = 0;
    for (const { id, grievanceId } of ended) {
      try {
        const done = await this.prisma.$transaction(async (tx) => {
          await lockCase(tx, grievanceId);
          return this.settle(tx, id);
        });
        if (done) closed++;
      } catch (error) {
        this.logger.error(`Vote ${id} could not be closed: ${String(error)}`);
      }
    }
    return closed;
  }

  /** The caller holds the case lock. */
  async settle(tx: Tx, id: string): Promise<boolean> {
    const item = await tx.revealRequest.findUniqueOrThrow({
      where: { id },
      include: { votes: { select: { voterId: true, approve: true } } },
    });
    if (item.status !== 'OPEN') return false;
    const now = this.clock.now();
    const voted = new Set(item.votes.map(({ voterId }) => voterId));
    const voters = await findVoters(tx, item.grievanceId);
    const approvals = item.votes.filter(({ approve }) => approve).length;
    const status = voteResult({
      approvals,
      rejections: item.votes.length - approvals,
      waiting: voters.filter((voter) => !voted.has(voter)).length,
      ended: item.endsAt <= now,
    });
    if (status === 'OPEN') return false;
    await tx.revealRequest.update({
      where: { id },
      data: { status, decidedAt: now },
    });
    const seniors = await activeStaff(tx, 'SENIOR_OFFICER');
    await notify(
      tx,
      [item.requestedById, ...seniors.map((senior) => senior.id)],
      {
        topic: status === 'APPROVED' ? 'reveal.approved' : 'reveal.rejected',
        key: id,
        grievanceId: item.grievanceId,
      },
    );
    if (status === 'APPROVED') {
      await notifyCitizen(tx, item.grievanceId, 'case.name-shown', id);
    }
    return true;
  }
}
