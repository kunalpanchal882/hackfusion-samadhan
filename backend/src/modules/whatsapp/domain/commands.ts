import type { Language } from '@hackfusion/shared';

export type Command =
  | { name: 'stop' | 'start' | 'help' | 'status' }
  | { name: 'language'; language: Language };

const WORDS: [Command, string[]][] = [
  [{ name: 'stop' }, ['stop', 'unsubscribe', 'रोकें', 'बंद करें', 'थांबवा']],
  [{ name: 'start' }, ['start', 'शुरू', 'शुरू करें', 'सुरू', 'सुरू करा']],
  [
    { name: 'help' },
    ['help', 'menu', 'hi', 'hello', 'hey', 'मदद', 'मदत', 'नमस्ते', 'नमस्कार'],
  ],
  [{ name: 'status' }, ['status', 'स्थिति', 'स्थिती']],
  [{ name: 'language', language: 'EN' }, ['english', 'अंग्रेज़ी', 'इंग्रजी']],
  [{ name: 'language', language: 'HI' }, ['hindi', 'हिंदी', 'हिन्दी']],
  [{ name: 'language', language: 'MR' }, ['marathi', 'मराठी']],
];

const normalize = (text: string) =>
  text
    .normalize('NFC')
    .toLowerCase()
    .replace(/[.!।,?]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

/** Only a message that is nothing but the command counts. "Stop the leak" is a complaint. */
export function readCommand(text: string): Command | null {
  const words = normalize(text);
  // "STATUS SAM-2026-000123" is what our own messages suggest.
  if (/^status sam-\d{4}-\d+$/.test(words)) return { name: 'status' };
  return WORDS.find(([, list]) => list.includes(words))?.[0] ?? null;
}

/** 1, 2 or 3, also in Devanagari digits. */
export function readChoice(text: string): 1 | 2 | 3 | null {
  const digit = normalize(text).replace(/[१२३]/g, (d) =>
    String('१२३'.indexOf(d) + 1),
  );
  return /^[123]$/.test(digit) ? (Number(digit) as 1 | 2 | 3) : null;
}

const MARATHI =
  /(^|\s)(आहे|आहेत|नाही|नाहीत|माझ\S*|आमच\S*|झाल\S*|येत|पाहिजे|करा|मध्ये|कृपया मला)(?=\s|$)/;

/** A first guess for people we do not know yet. They can switch at any time. */
export function guessLanguage(text: string | null): Language {
  if (!text || !/[\u0900-\u097F]/.test(text)) return 'EN';
  return MARATHI.test(text) ? 'MR' : 'HI';
}
