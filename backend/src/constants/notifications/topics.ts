import { CITIZEN_MESSAGES } from './citizen-messages.js';
import { STAFF_MESSAGES } from './staff-messages.js';
import type { LocalizedText } from './text.js';

/** Every topic has text in all languages, or the project does not compile. */
export const MESSAGES = { ...CITIZEN_MESSAGES, ...STAFF_MESSAGES };
export type Topic = keyof typeof MESSAGES;

export const isTopic = (value: string): value is Topic => value in MESSAGES;

export const messageFor = (topic: string): LocalizedText | null =>
  isTopic(topic) ? MESSAGES[topic] : null;

/** Staff topics that also go out by email. The rest stay in the inbox. */
export const STAFF_EMAIL_TOPICS: ReadonlySet<string> = new Set<Topic>([
  'task.assigned',
  'transfer.loop',
  'senior-officer.missing',
  'case.escalated-to-you',
  'case.intervention',
  'case.disputed',
  'case.citizen-silent',
  'draft.very-urgent',
  'whatsapp.unlinked',
]);

/** Messages that ask whether the problem is fixed. On WhatsApp a number can answer them. */
export const RESOLUTION_TOPICS: string[] = [
  'case.resolved',
  'reminder.resolution',
] satisfies Topic[];

/** One consent covers all updates about a citizen's own complaints. */
export const CASE_UPDATES = 'case-updates';
