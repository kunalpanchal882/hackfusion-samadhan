import type { Language } from '@hackfusion/shared';

const MARATHI =
  /(^|\s)(आहे|आहेत|नाही|नाहीत|माझ\S*|आमच\S*|झाल\S*|येत|पाहिजे|करा|मध्ये|कृपया मला)(?=\s|$)/;

/** A first guess for people we do not know yet. They can switch at any time. */
export function guessLanguage(text: string | null): Language {
  if (!text || !/[\u0900-\u097F]/.test(text)) return 'EN';
  return MARATHI.test(text) ? 'MR' : 'HI';
}
