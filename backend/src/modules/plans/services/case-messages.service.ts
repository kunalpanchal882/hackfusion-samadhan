import type { caseMessageSchema } from '@hackfusion/shared';
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { z } from 'zod';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Actor } from '../../auth/decorators/actor.js';
import { assertCaseVisible, caseScope } from '../../case-core/case-access.js';
import { notify } from '../../case-core/case-events.js';
import { isFinished } from '../../case-core/case-status.js';
import { ClockService } from '../../clock/services/clock.service.js';

type Tx = Prisma.TransactionClient;

/** The talk between the departments of one case. */
@Injectable()
export class CaseMessagesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: ClockService,
  ) {}

  /** Sending the same message again has no effect. */
  async add(
    actor: Actor,
    grievanceId: string,
    { clientMessageId, text }: z.output<typeof caseMessageSchema>,
  ): Promise<void> {
    await assertCaseVisible(this.prisma, grievanceId, caseScope(actor));
    await this.prisma.$transaction(async (tx) => {
      const { status, plan } = await tx.grievance.findUniqueOrThrow({
        where: { id: grievanceId },
        select: { status: true, plan: { select: { status: true } } },
      });
      if (!plan)
        throw new NotFoundException('Only one department works on this');
      if (isFinished(status))
        throw new ConflictException('This case is closed');
      const { count } = await tx.caseMessage.createMany({
        skipDuplicates: true,
        data: {
          grievanceId,
          authorId: actor.userId,
          clientMessageId,
          text,
          createdAt: this.clock.now(),
        },
      });
      if (count === 0) return;
      const readers = await this.readers(
        tx,
        actor,
        grievanceId,
        plan.status === 'DISPUTED',
      );
      // The text stays out, as with every notification.
      await notify(tx, readers, {
        topic: 'plan.message',
        key: `${actor.userId}:${clientMessageId}`,
        grievanceId,
      });
    });
  }

  /** The supervisors of the case, and whoever joined the talk or has to decide. */
  private async readers(
    tx: Tx,
    actor: Actor,
    grievanceId: string,
    disputed: boolean,
  ): Promise<string[]> {
    const onCase = {
      department: {
        tasks: { some: { grievanceId, status: { not: 'CANCELLED' } } },
      },
    } satisfies Prisma.UserWhereInput;
    const wrote = { caseMessages: { some: { grievanceId } } };
    const people = await tx.user.findMany({
      where: {
        id: { not: actor.userId },
        disabledAt: null,
        OR: [
          { role: 'SUPERVISOR', ...onCase },
          { role: 'OFFICER', ...onCase, ...wrote },
          { role: 'SENIOR_OFFICER', ...(!disputed && wrote) },
        ],
      },
      select: { id: true },
    });
    return people.map(({ id }) => id);
  }
}
