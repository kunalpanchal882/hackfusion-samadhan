/** Ignores case, spacing and punctuation, so "Shivaji-Nagar" equals "shivaji nagar". */
export const normalizePlace = (place: string): string =>
  place
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')
    .trim();

/**
 * Whether two names mean one place. "Shivaji Nagar" and "शिवाजी नगर" are compared by their
 * consonants, because nobody spells the vowels the same way in both scripts.
 */
export function isSamePlace(a: string, b: string): boolean {
  if (normalizePlace(a) === normalizePlace(b)) return true;
  if (DEVANAGARI.test(a) === DEVANAGARI.test(b)) return false;
  const consonants = consonantsOf(a);
  return consonants.length >= 3 && consonants === consonantsOf(b);
}

const DEVANAGARI = /[\u0900-\u097F]/;
const LETTERS: Record<string, string> = Object.fromEntries(
  [
    ['k', 'कख'],
    ['g', 'गघ'],
    ['c', 'चछ'],
    ['j', 'जझ'],
    ['t', 'टठतथ'],
    ['d', 'डढदध'],
    ['n', 'णनं'],
    ['p', 'पफ'],
    ['b', 'बभ'],
    ['s', 'शषस'],
    ['l', 'लळ'],
    ['m', 'म'],
    ['y', 'य'],
    ['r', 'र'],
    ['v', 'व'],
    // Upper case, so it is not read as the second letter of "bh" or "sh".
    ['H', 'ह'],
  ].flatMap(([latin, letters]) => Array.from(letters, (from) => [from, latin])),
);

const consonantsOf = (place: string): string =>
  normalizePlace(place)
    .normalize('NFD')
    .replace(/[\u0900-\u097F]/g, (letter) => LETTERS[letter] ?? '')
    .replace(/([kgcjtdpbs])h+/g, '$1')
    .toLowerCase()
    .replace(/f/g, 'p')
    .replace(/z/g, 'j')
    .replace(/w/g, 'v')
    .replace(/[^bcdghjklmnprstvy]/g, '')
    .replace(/(.)\1+/g, '$1');
