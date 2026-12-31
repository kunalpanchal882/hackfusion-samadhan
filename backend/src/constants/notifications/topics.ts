import { CITIZEN_MESSAGES } from './citizen-messages.js';
import { PLAN_MESSAGES } from './plan-messages.js';
import { REVEAL_MESSAGES } from './reveal-messages.js';
import { STAFF_MESSAGES } from './staff-messages.js';
import type { LocalizedText } from './text.js';

/** Every topic has text in all languages, or the project does not compile. */
export const MESSAGES = {
  ...CITIZEN_MESSAGES,
  ...STAFF_MESSAGES,
  ...PLAN_MESSAGES,
  ...REVEAL_MESSAGES,
};
export type Topic = keyof typeof MESSAGES;

export const isTopic = (value: string): value is Topic => value in MESSAGES;

export const messageFor = (topic: string): LocalizedText | null =>
  isTopic(topic) ? MESSAGES[topic] : null;

/** Staff topics that also go out by email. The rest stay in the inbox. */
export const STAFF_EMAIL_TOPICS: ReadonlySet<string> = new Set<Topic>([
  'task.assigned',
  'transfer.loop',
  'plan.answer-needed',
  'plan.disputed',
  'senior-officer.missing',
  'case.escalated-to-you',
  'case.intervention',
  'case.disputed',
  'case.citizen-silent',
  'case.very-urgent',
  'draft.very-urgent',
  'whatsapp.unlinked',
]);

/**
 * What a citizen gets by SMS and email, where every message costs money or quota: the start, the
 * end, a new owner, and anything that waits for them. The app and WhatsApp carry every update.
 */
export const IMPORTANT_TOPICS: ReadonlySet<string> = new Set<Topic>([
  'case.registered',
  'case.moved',
  'case.escalated',
  'case.resolved',
  'case.reopened',
  'details.requested',
  'reminder.details',
  'reminder.resolution',
]);

/** Updates that the citizen must answer, so an SMS spends letters on a link. */
export const ANSWER_TOPICS: ReadonlySet<string> = new Set<Topic>([
  'case.resolved',
  'details.requested',
  'reminder.details',
  'reminder.resolution',
]);

/** Messages that ask whether the problem is fixed. On WhatsApp a number can answer them. */
export const RESOLUTION_TOPICS: string[] = [
  'case.resolved',
  'reminder.resolution',
] satisfies Topic[];

/** One consent covers all updates about a citizen's own complaints. */
export const CASE_UPDATES = 'case-updates';

export const topicRules = (topic: string) => ({
  staffEmail: STAFF_EMAIL_TOPICS.has(topic),
  important: IMPORTANT_TOPICS.has(topic),
});
