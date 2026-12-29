import type { ExternalChannel } from '@hackfusion/shared';

export interface Recipient {
  role: string;
  /** Verified destinations the citizen consented to. */
  selected: ExternalChannel[];
  hasVerifiedEmail: boolean;
  hasVerifiedPhone: boolean;
}

/**
 * External channels for one notification. The inbox always gets a copy, so it is not listed.
 * `replyChannel` is the citizen's answer to "Preferred reply channel" on this complaint, which
 * replaces their general choice for that complaint.
 */
export function channelsFor(
  recipient: Recipient,
  topicGoesToStaffEmail: boolean,
  replyChannel: unknown,
): ExternalChannel[] {
  if (recipient.role !== 'CITIZEN') {
    return topicGoesToStaffEmail && recipient.hasVerifiedEmail ? ['EMAIL'] : [];
  }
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
