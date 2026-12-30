/** Turns a mobile number as people in India write it into E.164. Null for anything else. */
export function indianMobile(text: string): string | null {
  const digits = latinDigits(text).replace(/[\s()+-]/g, '');
  return (
    /^(?:91|0)?([6-9]\d{9})$/.exec(digits)?.[1].replace(/^/, '+91') ?? null
  );
}

/** Hindi and Marathi keyboards type "१२३". */
export const latinDigits = (text: string): string =>
  text.replace(/[०-९]/g, (digit) => String(digit.charCodeAt(0) - 0x966));
