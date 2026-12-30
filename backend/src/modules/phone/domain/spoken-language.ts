import type { Language } from '@hackfusion/shared';
import { guessLanguage } from '../../../common/language.js';
import { MIN_ENGLISH_WORDS } from '../../../constants/phone-voices.js';

export interface Passage {
  text: string;
  language: Language;
}

/**
 * Which voice reads which part. A reply is in the caller's language, except when the assistant
 * followed them into another one. Only the greeting holds several languages, and we wrote it, so
 * its sentences are looked up.
 */
export function passagesOf(
  text: string,
  chosen: Language | null,
  greeting: readonly Passage[],
): Passage[] {
  if (chosen) return [{ text, language: languageOf(text, chosen) }];
  const passages: Passage[] = [];
  for (const sentence of text.match(/[^.!?।]+[.!?।]*\s*/g) ?? [text]) {
    const known = greeting.find((part) => part.text.includes(sentence.trim()));
    const language = known?.language ?? languageOf(sentence, 'MR');
    const last = passages.at(-1);
    if (last?.language === language) last.text += sentence;
    else passages.push({ text: sentence, language });
  }
  return passages;
}

function languageOf(text: string, chosen: Language): Language {
  if (/\p{Script=Devanagari}/u.test(text)) {
    return chosen === 'EN' ? guessLanguage(text) : chosen;
  }
  // "S A M, 2 0 2 6" or "WhatsApp" inside a Marathi call stays with the Marathi voice.
  const words = text.match(/[a-z]{2,}/gi) ?? [];
  return words.length >= MIN_ENGLISH_WORDS ? 'EN' : chosen;
}
