import type { answerPlanSchema } from '@hackfusion/shared';
import {
  ConflictException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import type { z } from 'zod';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Actor } from '../../auth/decorators/actor.js';
import {
  assertCaseVisible,
  caseScope,
  requireDepartment,
} from '../../case-core/case-access.js';
import { recordAudit } from '../../case-core/case-events.js';
import { lockCase } from '../../case-core/case-lock.js';
import { ClockService } from '../../clock/services/clock.service.js';
import { openDepartments } from './plan-people.js';
import { PlanRoundsService } from './plan-rounds.service.js';

@Injectable()
export class PlanAnswersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly rounds: PlanRoundsService,
    private readonly clock: ClockService,
  ) {}

  /** A supervisor answers for the whole department, once per order. */
  async answer(
    actor: Actor,
    grievanceId: string,
    body: z.output<typeof answerPlanSchema>,
  ): Promise<void> {
    const departmentId = requireDepartment(actor);
    await assertCaseVisible(this.prisma, grievanceId, caseScope(actor));
    await this.prisma.$transaction(async (tx) => {
      await lockCase(tx, grievanceId);
      const now = this.clock.now();
      const plan = await tx.workPlan.findUnique({ where: { grievanceId } });
      if (plan?.status !== 'OPEN' || plan.endsAt <= now) {
        throw new ConflictException('This order is no longer open for answers');
      }
      if (plan.round !== body.round) {
        throw new ConflictException('The order has changed. Look at it again.');
      }
      if (!(await openDepartments(tx, grievanceId)).includes(departmentId)) {
        throw new ForbiddenException('Your department has no open task here');
      }
      const id = { grievanceId, round: plan.round, departmentId };
      const earlier = await tx.planAnswer.findUnique({
        where: { grievanceId_round_departmentId: id },
      });
      if (earlier) {
        throw new ConflictException('Your department has already answered');
      }
      await tx.planAnswer.create({
        data: {
          ...id,
          userId: actor.userId,
          agree: body.agree,
          reason: body.agree ? null : body.reason,
          createdAt: now,
        },
      });
      await recordAudit(tx, {
        actor,
        action: body.agree ? 'ORDER_AGREED' : 'ORDER_OBJECTED',
        entityType: 'Grievance',
        entityId: grievanceId,
        grievanceId,
        metadata: { round: plan.round },
        now,
      });
      await this.rounds.settle(tx, grievanceId);
    });
  }
}
