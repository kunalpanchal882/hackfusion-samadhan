import type { Language } from '@hackfusion/shared';

const LOCALE: Record<Language, string> = {
  EN: 'en-IN',
  HI: 'hi-IN',
  MR: 'mr-IN',
};

/** A day in India as people write it, such as "2 Jan 2027". */
export const shortDate = (
  when: Date | string | null,
  language: Language,
): string =>
  when
    ? new Intl.DateTimeFormat(LOCALE[language], {
        timeZone: 'Asia/Kolkata',
        dateStyle: 'medium',
      }).format(new Date(when))
    : '–';
