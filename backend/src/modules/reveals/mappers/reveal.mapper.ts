import type { CaseReveal, RevealToVote } from '@hackfusion/shared';
import type { Prisma } from '../../../generated/prisma/client.js';

export const withVotes = {
  votes: { select: { approve: true } },
} satisfies Prisma.RevealRequestInclude;

/** Only what a supervisor of another department may know about the case. */
export const forVoter = {
  id: true,
  reason: true,
  endsAt: true,
  grievance: {
    select: {
      reference: true,
      taluka: true,
      category: { select: { subcategory: true } },
    },
  },
} satisfies Prisma.RevealRequestSelect;

/** Totals only. Nobody on the case learns who voted how. */
export const toCaseReveal = (
  item: Prisma.RevealRequestGetPayload<{ include: typeof withVotes }>,
): CaseReveal => {
  const approvals = item.votes.filter(({ approve }) => approve).length;
  return {
    id: item.id,
    status: item.status,
    reason: item.reason,
    approvals,
    rejections: item.votes.length - approvals,
    endsAt: item.endsAt.toISOString(),
  };
};

export const toRevealToVote = ({
  id,
  reason,
  endsAt,
  grievance,
}: Prisma.RevealRequestGetPayload<{
  select: typeof forVoter;
}>): RevealToVote => ({
  id,
  reference: grievance.reference,
  category: grievance.category?.subcategory ?? null,
  taluka: grievance.taluka,
  reason,
  endsAt: endsAt.toISOString(),
});
