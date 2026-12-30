import type { CaseMessage, CasePlan, PlanToAnswer } from '@hackfusion/shared';
import type { Prisma } from '../../../generated/prisma/client.js';
import type { Actor } from '../../auth/decorators/actor.js';
import { isFinished, OPEN_TASK } from '../../case-core/case-status.js';
import { excerptOf } from '../../case-core/excerpt.js';

export const planInclude = {
  decidedBy: { select: { name: true } },
  answers: true,
  grievance: {
    select: {
      status: true,
      departmentId: true,
      tasks: {
        where: { status: { in: [...OPEN_TASK] } },
        orderBy: [{ primary: 'desc' }, { createdAt: 'asc' }, { id: 'asc' }],
        select: { department: { select: { id: true, name: true } } },
      },
    },
  },
} satisfies Prisma.WorkPlanInclude;
type Plan = Prisma.WorkPlanGetPayload<{ include: typeof planInclude }>;
type Message = Prisma.CaseMessageGetPayload<{
  include: { author: { include: { department: true } } };
}>;

/** `words` is false for an admin who follows a protected case without what people wrote. */
export function toCasePlan(
  plan: Plan,
  messages: Message[],
  actor: Actor,
  words: boolean,
): CasePlan {
  const { status, round, grievance } = plan;
  const names = new Map(
    grievance.tasks.map(({ department: { id, name } }) => [id, name]),
  );
  const departments = [...names].map(([id, name]) => {
    const answer = plan.answers.find(
      (item) => item.round === round && item.departmentId === id,
    );
    return {
      id,
      name,
      answer: answer ? (answer.agree ? 'AGREED' : 'OBJECTED') : null,
      reason: words ? (answer?.reason ?? null) : null,
    } satisfies CasePlan['departments'][number];
  });
  const running = !isFinished(grievance.status);
  const own = departments.find(({ id }) => id === actor.departmentId);
  const supervisor = running && actor.role === 'SUPERVISOR';
  return {
    status,
    round,
    endsAt: plan.endsAt.toISOString(),
    departments,
    decision:
      words && plan.decisionReason
        ? { by: plan.decidedBy?.name ?? null, reason: plan.decisionReason }
        : null,
    messages: messages.map(toMessage),
    canAnswer: supervisor && status === 'OPEN' && own?.answer === null,
    canChange:
      supervisor &&
      names.size > 1 &&
      actor.departmentId === grievance.departmentId &&
      (status === 'OPEN' || status === 'AGREED'),
    canDecide: running && names.size > 1 && actor.role === 'SENIOR_OFFICER',
    canWrite: running && actor.role !== 'ADMIN',
  };
}

const toMessage = ({ id, author, text, createdAt }: Message): CaseMessage => ({
  id,
  author: { id: author.id, name: author.name, role: author.role },
  department: author.department?.name ?? null,
  text,
  createdAt: createdAt.toISOString(),
});

export const planToAnswer = (departmentId: string) =>
  ({
    round: true,
    endsAt: true,
    answers: { where: { departmentId }, select: { round: true } },
    grievance: {
      select: {
        id: true,
        reference: true,
        category: { select: { subcategory: true } },
        taluka: true,
        locality: true,
        priority: true,
        submittedAt: true,
        // Only for `excerptOf`, which leaves out protected cases.
        description: true,
        sensitive: true,
        identityHiding: true,
      },
    },
  }) satisfies Prisma.WorkPlanSelect;

export const toPlanToAnswer = ({
  endsAt,
  grievance,
}: Prisma.WorkPlanGetPayload<{
  select: ReturnType<typeof planToAnswer>;
}>): PlanToAnswer => ({
  id: grievance.id,
  reference: grievance.reference,
  category: grievance.category?.subcategory ?? null,
  excerpt: excerptOf(grievance),
  taluka: grievance.taluka,
  locality: grievance.locality,
  priority: grievance.priority,
  submittedAt: grievance.submittedAt?.toISOString() ?? null,
  endsAt: endsAt.toISOString(),
});
