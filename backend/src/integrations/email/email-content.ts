import type { Language } from '@hackfusion/shared';

/** Good news, something the reader must do, or neither. Decides the colour. */
export type Tone = 'info' | 'good' | 'attention';

/** The parts of an email. The template leaves out whatever is empty. */
export interface EmailContent {
  language: Language;
  tone: Tone;
  /** Also the heading. */
  subject: string;
  body: string;
  /** What happens next, with its own heading. */
  next: { label: string; text: string } | null;
  facts: { label: string; value: string }[];
  button: { text: string; url: string };
  footer: string;
}

const ACCENT: Record<Tone, string> = {
  info: '#1d5fd1',
  good: '#18794e',
  attention: '#b45309',
};

/** For readers without HTML, and for an EmailJS template that only shows {{message}}. */
export const toPlainText = ({
  body,
  facts,
  next,
  button,
  footer,
}: EmailContent): string =>
  [
    body,
    facts.map(({ label, value }) => `${label}: ${value}`).join('\n'),
    next && `${next.label}: ${next.text}`,
    `${button.text}:\n${button.url}`,
    footer,
  ]
    .filter(Boolean)
    .join('\n\n');

/** The names used in docs/emailjs-template.html. */
export const templateParams = (email: EmailContent) => ({
  subject: email.subject,
  message: toPlainText(email),
  language: email.language.toLowerCase(),
  accent: ACCENT[email.tone],
  body: email.body,
  has_facts: email.facts.length > 0,
  facts: email.facts,
  next_label: email.next?.label ?? '',
  next_step: email.next?.text ?? '',
  button_text: email.button.text,
  button_url: email.button.url,
  footer: email.footer,
});
