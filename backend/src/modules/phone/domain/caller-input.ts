export type CallerInput =
  { kind: 'speech'; text: string } | { kind: 'keys'; keys: string };

export interface Turn {
  /** Grows with every new thing the caller says, so a repeated request is recognised. */
  number: number;
  /** Position of our last answer. The same position twice means the caller did not hear it. */
  since: number;
  input: CallerInput;
  /** Everything a live voice said so far. Missing when our own text is spoken as it is. */
  voice?: string;
}

/** How Vapi writes typed keys into the conversation. */
export const KEYPAD_ENTRY = "User's Keypad Entry:";
const KEYS = new RegExp(`${KEYPAD_ENTRY}\\s*([\\d*]+)`, 'g');

/**
 * What the caller said or typed since we last spoke. We keep our own history, so the rest of the
 * request is ignored. Null when the caller has said nothing yet.
 */
export function readTurn(
  messages: { role: string; content: string }[],
): Turn | null {
  const lastAnswer = messages.findLastIndex((m) => m.role === 'assistant');
  const said = messages
    .slice(lastAnswer + 1)
    .filter((m) => m.role === 'user')
    .map((m) => m.content)
    .join(' ')
    .trim();
  if (!said) return null;
  const number = messages.filter((m) => m.role === 'user').length;
  return { number, since: lastAnswer, input: inputOf(said) };
}

/** Keys win over speech, and are never mixed with it: they may be a code. */
export function inputOf(said: string): CallerInput {
  const keys = [...said.matchAll(KEYS)].map((match) => match[1]).join('');
  return keys ? { kind: 'keys', keys } : { kind: 'speech', text: said };
}

const YES =
  /^(yes|yeah|ok|okay|send|send it|submit|yes send it|yes submit|हाँ|हां|जी|जी हाँ|जी हां|भेजो|भेज दो|भेजें|भेज दीजिए|हो|होय|पाठवा|हो पाठवा)$/;
const NO = /^(no|nope|not now|नहीं|जी नहीं|नको|नाही)$/;

/** Only a short, clear answer counts. "Yes, but the street is wrong" is a correction. */
export function readYesNo(text: string): 'yes' | 'no' | null {
  const words = text
    .normalize('NFC')
    .toLowerCase()
    .replace(/[.,!?।]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (YES.test(words)) return 'yes';
  return NO.test(words) ? 'no' : null;
}

/** A key, or the spoken word for the first two. */
export function readAnswer(input: CallerInput): string | null {
  if (input.kind === 'keys') return input.keys;
  const answer = readYesNo(input.text);
  if (!answer) return null;
  return answer === 'yes' ? '1' : '2';
}
