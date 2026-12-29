/** Emails, and digit runs long enough to be a phone, Aadhaar or account number. */
const EMAIL = /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.\p{L}{2,}/gu;
const LONG_NUMBER = /\+?\p{Nd}(?:[\s().-]?\p{Nd}){7,}/gu;

/** Removes contact details that people type into free text. Names need a separate check. */
export const redact = (text: string) =>
  text
    .replace(EMAIL, '[email removed]')
    .replace(LONG_NUMBER, '[number removed]');
