import type { CaseDetail, Language } from '@hackfusion/shared';

/** The complaint as the citizen will send it. They wrote it, and it goes back only to them. */
export const summarize = (draft: CaseDetail): string =>
  [
    draft.category?.subcategory,
    [draft.locality, draft.taluka].filter(Boolean).join(', '),
    draft.description,
    ...(draft.attachments.length > 0 ? [`📎 ${draft.attachments.length}`] : []),
  ]
    .filter(Boolean)
    .join('\n');

const LOCALE: Record<Language, string> = {
  EN: 'en-IN',
  HI: 'hi-IN',
  MR: 'mr-IN',
};

export const shortDate = (iso: string | null, language: Language): string =>
  iso
    ? new Intl.DateTimeFormat(LOCALE[language], {
        timeZone: 'Asia/Kolkata',
        dateStyle: 'medium',
      }).format(new Date(iso))
    : '–';

export const fill = (template: string, values: Record<string, string>) =>
  template.replace(/\{\{(\w+)\}\}/g, (_, name: string) => values[name] ?? '–');
