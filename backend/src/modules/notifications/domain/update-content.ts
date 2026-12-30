import type { Language } from '@hackfusion/shared';
import { LAYOUT_TEXT } from '../../../constants/notifications/layout-text.js';
import type {
  EmailContent,
  Tone,
} from '../../../integrations/email/email-content.js';

/** One update, ready to be laid out for any channel. */
export interface Update {
  language: Language;
  forStaff: boolean;
  tone: Tone;
  title: string;
  body: string;
  /** What to do or expect. Null when the body already says it. */
  next: string | null;
  /** Empty for a protected case. */
  facts: { label: string; value: string; icon: string }[];
  link: string;
  /** The reader has to open the link, so an SMS includes it. */
  linkNeeded: boolean;
  aboutCase: boolean;
  /** How to answer with a number. WhatsApp only. */
  replyHint: string | null;
}

const ICON: Record<Tone, string> = { info: '🔔', good: '✅', attention: '❗' };

/** An address of the developer's own computer opens nowhere else. */
const opensAnywhere = (link: string) =>
  !['localhost', '127.0.0.1'].includes(new URL(link).hostname);

/** Short, because every 70 letters of Hindi or Marathi cost one more message. */
export const toSms = ({ language, body, link, linkNeeded }: Update): string =>
  [
    `${LAYOUT_TEXT[language].sender}: ${body}`,
    ...(linkNeeded && opensAnywhere(link) ? [link] : []),
  ].join('\n');

export function toWhatsApp(update: Update): string {
  const { tone, title, body, facts, next, replyHint, link } = update;
  const extra = facts.filter(({ value }) => !body.includes(value));
  return [
    `${ICON[tone]} *${title}*`,
    body,
    extra
      .map(({ icon, label, value }) => `${icon} ${label}: ${value}`)
      .join('\n'),
    replyHint ?? next,
    opensAnywhere(link) && link,
  ]
    .filter(Boolean)
    .join('\n\n');
}

export function toEmail(update: Update): EmailContent {
  const { language, forStaff, tone, title, body, facts, next, link } = update;
  const text = LAYOUT_TEXT[language];
  return {
    language,
    tone,
    subject: title,
    body,
    next: next ? { label: text.next, text: next } : null,
    facts: facts.map(({ label, value }) => ({ label, value })),
    button: {
      text: update.aboutCase && !forStaff ? text.openCase : text.open,
      url: link,
    },
    footer: forStaff ? text.whyStaff : text.whyCitizen,
  };
}
