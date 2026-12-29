import type { CaseDetail } from '@hackfusion/shared';

/** "SAM-2026-000123" becomes "S A M, 2 0 2 6, 0 0 0 1 2 3", so every sign is heard. */
export const spell = (reference: string): string =>
  reference
    .split('-')
    .map((part) => part.split('').join(' '))
    .join(', ');

export const speakSummary = (draft: CaseDetail): string =>
  [
    draft.category?.subcategory,
    [draft.locality, draft.taluka].filter(Boolean).join(', '),
    draft.description?.replace(/\s+/g, ' ').replace(/[.।]+$/, ''),
  ]
    .filter(Boolean)
    .join('. ');
