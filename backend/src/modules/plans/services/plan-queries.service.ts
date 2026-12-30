import type { CasePlan, PlanToAnswer } from '@hackfusion/shared';
import { Injectable, NotFoundException } from '@nestjs/common';
import { CASE_MESSAGES_SHOWN } from '../../../constants/plans.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Actor } from '../../auth/decorators/actor.js';
import {
  assertCaseVisible,
  caseScope,
  requireDepartment,
  wordsScope,
} from '../../case-core/case-access.js';
import { FINISHED_CASE, OPEN_TASK } from '../../case-core/case-status.js';
import {
  planInclude,
  planToAnswer,
  toCasePlan,
  toPlanToAnswer,
} from '../mappers/plan.mapper.js';

@Injectable()
export class PlanQueriesService {
  constructor(private readonly prisma: PrismaService) {}

  async get(actor: Actor, grievanceId: string): Promise<CasePlan> {
    await assertCaseVisible(this.prisma, grievanceId, caseScope(actor));
    const plan = await this.prisma.workPlan.findUnique({
      where: { grievanceId },
      include: planInclude,
    });
    if (!plan) throw new NotFoundException('Only one department works on this');
    const mayRead = await this.prisma.grievance.count({
      where: { AND: [{ id: grievanceId }, wordsScope(actor)] },
    });
    const messages = mayRead
      ? await this.prisma.caseMessage.findMany({
          where: { grievanceId },
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          take: CASE_MESSAGES_SHOWN,
          include: { author: { include: { department: true } } },
        })
      : [];
    return toCasePlan(plan, messages.toReversed(), actor, mayRead > 0);
  }

  /** Cases on which this supervisor's department has not answered yet. */
  async waitingFor(actor: Actor): Promise<PlanToAnswer[]> {
    const departmentId = requireDepartment(actor);
    const plans = await this.prisma.workPlan.findMany({
      where: {
        status: 'OPEN',
        grievance: {
          status: { notIn: [...FINISHED_CASE] },
          tasks: { some: { departmentId, status: { in: [...OPEN_TASK] } } },
        },
      },
      select: planToAnswer(departmentId),
      orderBy: { endsAt: 'asc' },
      take: 100,
    });
    return plans
      .filter(({ round, answers }) =>
        answers.every((answer) => answer.round !== round),
      )
      .map(toPlanToAnswer);
  }
}
