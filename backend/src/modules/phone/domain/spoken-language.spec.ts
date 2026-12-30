import { describe, expect, it } from 'vitest';
import { GREETING, GREETING_PARTS } from '../../../constants/phone-messages.js';
import { passagesOf } from './spoken-language.js';

const languages = (text: string, chosen: 'MR' | 'HI' | 'EN' | null) =>
  passagesOf(text, chosen, GREETING_PARTS).map(({ language }) => language);

describe('passagesOf', () => {
  it('reads each part of the greeting in its own language', () => {
    const passages = passagesOf(GREETING, null, GREETING_PARTS);
    expect(passages.map(({ language }) => language)).toEqual([
      'MR',
      'HI',
      'EN',
    ]);
    expect(passages.map(({ text }) => text).join('')).toBe(GREETING);
  });

  it('knows a piece of the greeting that arrives alone', () => {
    expect(languages('मराठीसाठी 1 दाबा.', null)).toEqual(['MR']);
    expect(languages('हिंदी के लिए 2 दबाइए।', null)).toEqual(['HI']);
  });

  it('keeps the language of the call for numbers and short English words', () => {
    expect(languages('S A M, 2 0 2 6, 0 0 0 1 2 3.', 'MR')).toEqual(['MR']);
    expect(languages('WhatsApp', 'HI')).toEqual(['HI']);
    expect(languages('शिकायत WhatsApp पर भेज दी गई।', 'HI')).toEqual(['HI']);
  });

  it('follows the assistant into another language', () => {
    expect(languages('What is the problem, and where is it?', 'MR')).toEqual([
      'EN',
    ]);
    expect(languages('पाणी कधीपासून येत नाही?', 'EN')).toEqual(['MR']);
  });
});
