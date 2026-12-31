import type { InboxItem, Language } from '@hackfusion/shared';
import { messageFor } from '../../../constants/notifications/topics.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import { shortDate } from '../../../common/short-date.js';
import { render, type Values } from '../domain/render.js';

export const withCase = {
  grievance: {
    select: {
      reference: true,
      status: true,
      dueAt: true,
      escalationDueAt: true,
      sensitive: true,
      identityHiding: true,
      answers: true,
      department: { select: { name: true } },
      category: { select: { subcategory: true } },
    },
  },
} satisfies Prisma.NotificationInclude;
export type NotificationWithCase = Prisma.NotificationGetPayload<{
  include: typeof withCase;
}>;

/** Contains no complaint text and no identity. */
export function valuesOf(
  item: NotificationWithCase,
  language: Language,
): Values {
  const { grievance } = item;
  const deadline = grievance?.escalationDueAt ?? grievance?.dueAt;
  // An update about one of several departments names that one, not the lead.
  const { ref, taluka, department } = item.variables as {
    /** For people who may know the number but not open the case. */
    ref?: string;
    taluka?: string;
    department?: string;
  };
  return {
    ref: grievance?.reference ?? ref,
    department: department ?? grievance?.department?.name,
    dueDate: deadline && shortDate(deadline, language),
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
    case: item.grievance && {
      reference: item.grievance.reference,
      subcategory: item.grievance.category?.subcategory ?? null,
    },
    title: message.title,
    body: render(message.body, valuesOf(item, language)),
    createdAt: item.createdAt.toISOString(),
    readAt: item.readAt?.toISOString() ?? null,
  };
}
