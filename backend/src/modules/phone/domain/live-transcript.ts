import type { CallMessage } from '../../../integrations/vapi/vapi-payloads.js';
import { inputOf, KEYPAD_ENTRY, type Turn } from './caller-input.js';

/** So much of a complaint must be heard in the voice's own words before a key can send it. */
const READ_OUT_SHARE = 0.6;

/**
 * Finds what is new in a call with a live voice. That voice talks while we work, so its last
 * sentence does not mark where we were. We remember what we already handled.
 */
export class LiveTranscript {
  /** Can hold a typed code, so it stays in memory. */
  private handled = '';
  private messages = 0;
  private turns = 0;

  /** Null when the caller added nothing since the last request. */
  next(messages: CallMessage[]): Turn | null {
    const said = messages.filter(({ role }) => role === 'user');
    const all = join(said);
    const fresh = all.startsWith(this.handled)
      ? all.slice(this.handled.length).trim()
      : this.afterCorrection(said);
    this.handled = all;
    this.messages = said.length;
    if (!fresh) return null;
    const number = ++this.turns;
    const voice = join(messages.filter(({ role }) => role === 'assistant'));
    return { number, since: number, input: inputOf(fresh), voice };
  }

  /** Earlier words were rewritten. Old keys must never count a second time. */
  private afterCorrection(said: CallMessage[]): string {
    const added = said.slice(this.messages);
    if (added.length > 0) return join(added);
    const last = said.at(-1)?.text ?? '';
    return last.includes(KEYPAD_ENTRY) ? '' : last;
  }
}

/** The live voice uses its own words, so this checks that the caller really heard the text. */
export function wasReadOut(text: string, spoken: string): boolean {
  const heard = new Set(wordsOf(spoken));
  const words = [...new Set(wordsOf(text))];
  const found = words.filter((word) => heard.has(word)).length;
  return found >= words.length * READ_OUT_SHARE;
}

const wordsOf = (text: string) =>
  text
    .normalize('NFC')
    .toLowerCase()
    .match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];

const join = (messages: CallMessage[]) =>
  messages
    .map(({ text }) => text.trim())
    .filter(Boolean)
    .join(' ');
