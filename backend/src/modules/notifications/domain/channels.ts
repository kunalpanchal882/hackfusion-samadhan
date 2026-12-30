import type { ExternalChannel } from '@hackfusion/shared';

export interface Recipient {
  role: string;
  /** Verified destinations the citizen consented to. */
  selected: ExternalChannel[];
  hasVerifiedEmail: boolean;
  hasVerifiedPhone: boolean;
}

/** One message here costs money or quota. */
const PAID: ExternalChannel[] = ['SMS', 'EMAIL'];

/**
 * External channels for one notification. The inbox always gets a copy, so it is not listed.
 * `replyChannel` is the citizen's answer to "Preferred reply channel" on this complaint, which
 * replaces their general choice for that complaint. Paid channels carry only important updates.
 */
export function channelsFor(
  recipient: Recipient,
  topic: { staffEmail: boolean; important: boolean },
  replyChannel: unknown,
): ExternalChannel[] {
  if (recipient.role !== 'CITIZEN') {
    return topic.staffEmail && recipient.hasVerifiedEmail ? ['EMAIL'] : [];
  }
  return citizenChannels(recipient, replyChannel).filter(
    (channel) => topic.important || !PAID.includes(channel),
  );
}

function citizenChannels(
  recipient: Recipient,
  replyChannel: unknown,
): ExternalChannel[] {
  switch (replyChannel) {
    case 'portal':
      return [];
    case 'sms':
      return recipient.hasVerifiedPhone ? ['SMS'] : [];
    case 'email':
      return recipient.hasVerifiedEmail ? ['EMAIL'] : [];
    default:
      return recipient.selected;
  }
}
