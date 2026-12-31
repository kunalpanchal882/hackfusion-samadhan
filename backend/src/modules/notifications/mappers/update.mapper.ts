import type { Language } from '@hackfusion/shared';
import { LAYOUT_TEXT } from '../../../constants/notifications/layout-text.js';
import {
  NEXT_STEPS,
  TONES,
} from '../../../constants/notifications/next-steps.js';
import {
  ANSWER_TOPICS,
  isTopic,
  RESOLUTION_TOPICS,
} from '../../../constants/notifications/topics.js';
import {
  STATUS_TEXT,
  WHATSAPP_TEXT,
} from '../../../constants/whatsapp-messages.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import { render } from '../domain/render.js';
import type { Update } from '../domain/update-content.js';
import { valuesOf, withCase } from './notification.mapper.js';

export const updateInclude = {
  template: true,
  notification: {
    include: { ...withCase, recipient: { select: { role: true } } },
  },
} satisfies Prisma.NotificationDeliveryInclude;
export type Delivery = Prisma.NotificationDeliveryGetPayload<{
  include: typeof updateInclude;
}>;

/** A message about a protected case says only that there is one. */
export function updateOf(delivery: Delivery, website: string): Update {
  const { template, notification } = delivery;
  const { language } = template;
  const { topic, grievance } = notification;
  const known = isTopic(topic) ? topic : null;
  const hidden = Boolean(grievance?.sensitive || grievance?.identityHiding);
  const forStaff = notification.recipient.role !== 'CITIZEN';
  const values = valuesOf(notification, language);
  return {
    language,
    forStaff,
    tone: (!hidden && known && TONES[known]) || 'info',
    title: template.subject ?? '',
    body: render(template.body, values),
    next: (!hidden && known && NEXT_STEPS[known]?.[language]) || null,
    facts: hidden ? [] : factsOf(delivery, language),
    link: new URL(pathFor(delivery, hidden), website).href,
    linkNeeded: hidden || ANSWER_TOPICS.has(topic),
    aboutCase: Boolean(grievance?.reference) && !hidden,
    replyHint:
      RESOLUTION_TOPICS.includes(topic) && !hidden
        ? WHATSAPP_TEXT[language].resolutionChoices
        : null,
  };
}

function factsOf(
  { notification }: Delivery,
  language: Language,
): Update['facts'] {
  const { grievance } = notification;
  if (!grievance?.reference) return [];
  const text = LAYOUT_TEXT[language];
  const { dueDate, department } = valuesOf(notification, language);
  return [
    { icon: '📄', label: text.reference, value: grievance.reference },
    {
      icon: '📌',
      label: text.status,
      value: STATUS_TEXT[language][grievance.status],
    },
    {
      icon: '🏢',
      label: text.department,
      value: department ?? '',
    },
    { icon: '📅', label: text.dueDate, value: dueDate ?? '' },
  ].filter(({ value }) => value);
}

/** The page where the reader can act. It asks them to sign in first. */
function pathFor({ notification }: Delivery, hidden: boolean): string {
  const { grievanceId, recipient, topic } = notification;
  if (recipient.role === 'ADMIN') {
    if (topic === 'whatsapp.unlinked') return '/account#whatsapp-setup';
    if (topic === 'delivery.failed') return '/admin/activity?show=failedMessages';
    return '/work/cases';
  }
  const forStaff = recipient.role !== 'CITIZEN';
  if (hidden || !grievanceId) return forStaff ? '/work/updates' : '/updates';
  if (forStaff) return `/work/cases/${grievanceId}`;
  return `/complaints/${grievanceId}`;
}
