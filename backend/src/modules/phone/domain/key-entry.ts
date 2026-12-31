const START_AGAIN = '*';

/** Joins the parts of a code or number that was typed with pauses. A star clears what came before. */
export const addKeys = (typed: string, keys: string): string =>
  `${typed}${keys}`.split(START_AGAIN).at(-1)!.replace(/\D/g, '');

/** Only a code or number that begins with 0 is a request to stop. Neither can start that way. */
export const wantsToStop = (typed: string): boolean => typed === '0';

/** Three digits in a row, also as "1 2 3" or in Devanagari. It can be a code said aloud. */
export const saysDigits = (text: string): boolean =>
  /(?:\p{Nd}[\s,.-]*){3}/u.test(text);
