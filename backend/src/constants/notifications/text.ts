import type { Language } from '@hackfusion/shared';

export interface MessageText {
  title: string;
  /** May use {{ref}}, {{department}}, {{dueDate}} and {{taluka}}. */
  body: string;
}

export type LocalizedText = Record<Language, MessageText>;

/** Shorthand that keeps the three languages side by side for review. */
export const text = (
  en: [title: string, body: string],
  hi: [title: string, body: string],
  mr: [title: string, body: string],
): LocalizedText => ({
  EN: { title: en[0], body: en[1] },
  HI: { title: hi[0], body: hi[1] },
  MR: { title: mr[0], body: mr[1] },
});
