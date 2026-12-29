/** Ignores case, spacing and punctuation, so "Shivaji-Nagar" equals "shivaji nagar". */
export const normalizePlace = (place: string): string =>
  place
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')
    .trim();
