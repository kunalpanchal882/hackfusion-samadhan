import type { CaseDetail } from '@hackfusion/shared';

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
