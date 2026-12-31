import { Injectable, Logger } from '@nestjs/common';
import { REVEAL_REMINDER_MS } from '../../../constants/reveals.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { activeStaff } from '../../case-core/assignment.js';
import { notify } from '../../case-core/case-events.js';
import { lockCase } from '../../case-core/case-lock.js';
import { notifyCitizen } from '../../case-core/citizen-updates.js';
import { ClockService } from '../../clock/services/clock.service.js';
import { voteResult } from '../domain/vote-result.js';
import { findCaseSupervisors, findVoters } from './reveal-voters.js';

type Tx = Prisma.TransactionClient;

/** Reminds voters, and ends votes early when the result is certain or when the time is over. */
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

  /** Once for everyone who has not voted when the last day begins. Safe to run any number of times. */
  async remindVoters(): Promise<number> {
    const now = this.clock.now();
    const ending = await this.prisma.revealRequest.findMany({
      where: {
        status: 'OPEN',
        endsAt: {
          gt: now,
          lte: new Date(now.getTime() + REVEAL_REMINDER_MS),
        },
      },
      select: { id: true, grievanceId: true },
    });
    let reminded = 0;
    for (const { id, grievanceId } of ending) {
      try {
        reminded += await this.prisma.$transaction(async (tx) => {
          await lockCase(tx, grievanceId);
          return this.remind(tx, id);
        });
      } catch (error) {
        this.logger.error(`Vote ${id} had no reminder: ${String(error)}`);
      }
    }
    return reminded;
  }

  private async remind(tx: Tx, id: string): Promise<number> {
    const { status, grievanceId, grievance, votes } =
      await tx.revealRequest.findUniqueOrThrow({
        where: { id },
        select: {
          status: true,
          grievanceId: true,
          grievance: { select: { reference: true } },
          votes: { select: { voterId: true } },
        },
      });
    if (status !== 'OPEN') return 0;
    const topic = 'reveal.vote-reminder';
    const told = await tx.notification.findMany({
      where: { topic, deduplicationKey: id },
      select: { recipientId: true },
    });
    const done = new Set([
      ...votes.map(({ voterId }) => voterId),
      ...told.map(({ recipientId }) => recipientId),
    ]);
    const missing = (await findVoters(tx, grievanceId)).filter(
      (voter) => !done.has(voter),
    );
    if (missing.length === 0) return 0;
    // Without the case, because voters may not open it.
    const variables = { ref: grievance.reference };
    await notify(tx, missing, { topic, key: id, variables });
    return missing.length;
  }

  /** The caller holds the case lock. */
  async settle(tx: Tx, id: string): Promise<boolean> {
    const item = await tx.revealRequest.findUniqueOrThrow({
      where: { id },
      include: {
        votes: { select: { voterId: true, approve: true } },
        grievance: { select: { reference: true } },
      },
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
    const onCase = await findCaseSupervisors(tx, item.grievanceId);
    await notify(
      tx,
      [item.requestedById, ...onCase, ...seniors.map((senior) => senior.id)],
      {
        topic: status === 'APPROVED' ? 'reveal.approved' : 'reveal.rejected',
        key: id,
        grievanceId: item.grievanceId,
      },
    );
    await notify(tx, [...voted], {
      topic:
        status === 'APPROVED'
          ? 'reveal.voter-approved'
          : 'reveal.voter-rejected',
      key: id,
      variables: { ref: item.grievance.reference },
    });
    if (status === 'APPROVED') {
      await notifyCitizen(tx, item.grievanceId, 'case.name-shown', id);
    }
    return true;
  }
}
