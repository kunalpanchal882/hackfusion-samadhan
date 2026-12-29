import type { InboxItem, Language } from '@hackfusion/shared';
import { messageFor } from '../../../constants/notifications/topics.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import { indiaDate } from '../../policy/domain/policy-rules.js';
import { render, type Values } from '../domain/render.js';

export const withCase = {
  grievance: {
    select: {
      reference: true,
      dueAt: true,
      escalationDueAt: true,
      sensitive: true,
      identityHiding: true,
      answers: true,
      department: { select: { name: true } },
    },
  },
} satisfies Prisma.NotificationInclude;
export type NotificationWithCase = Prisma.NotificationGetPayload<{
  include: typeof withCase;
}>;

/** Contains no complaint text and no identity. */
export function valuesOf(item: NotificationWithCase): Values {
  const { grievance } = item;
  const deadline = grievance?.escalationDueAt ?? grievance?.dueAt;
  const { taluka } = item.variables as { taluka?: string };
  return {
    ref: grievance?.reference,
    department: grievance?.department?.name,
    dueDate: deadline ? indiaDate(deadline) : null,
    taluka,
  };
}

/** Null for a topic this version no longer knows. */
export function toInboxItem(
  item: NotificationWithCase,
  language: Language,
): InboxItem | null {
  const message = messageFor(item.topic)?.[language];
  if (!message) return null;
  return {
    id: item.id,
    topic: item.topic,
    grievanceId: item.grievanceId,
    title: message.title,
    body: render(message.body, valuesOf(item)),
    createdAt: item.createdAt.toISOString(),
    readAt: item.readAt?.toISOString() ?? null,
  };
}
