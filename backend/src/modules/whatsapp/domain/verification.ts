import { latinDigits } from '../../../common/mobile.js';
import { OTP_LENGTH } from '../../../constants/phone.js';
import { z } from 'zod';

/** What we wait for while someone verifies their number by chat. Private parts are encrypted. */
export const verificationSchema = z.object({
  /** `urgent`: danger to people, so the assistant answers before the number is checked. */
  step: z.enum(['name', 'number', 'code', 'urgent']),
  startedAt: z.number(),
  codesSent: z.number(),
  name: z.string().optional(),
  phone: z.string().optional(),
  challengeId: z.string().optional(),
  /** What they wrote first. It is answered as soon as the number is checked. */
  held: z.object({ id: z.string(), text: z.string() }).optional(),
  /** A finished draft whose summary comes after the check. */
  draftId: z.string().optional(),
  /** A very urgent complaint is already registered. The check only brings updates. */
  registered: z.boolean().optional(),
});
export type Verification = z.output<typeof verificationSchema>;

/** Only something that looks like a name. A complaint sent instead gets the question again. */
export function readName(text: string): string | null {
  const name = text.replace(/\s+/g, ' ').trim();
  const fits = /^[\p{L}\p{M}][\p{L}\p{M}.' -]{1,59}$/u.test(name);
  return fits && name.split(' ').length <= 4 ? name : null;
}

export function readCode(text: string): string | null {
  const code = latinDigits(text).replace(/[\s-]/g, '');
  return new RegExp(`^\\d{${OTP_LENGTH}}$`).test(code) ? code : null;
}

const SKIP = ['skip', 'छोड़ें', 'छोड़ो', 'वगळा'];

export const wantsToSkip = (text: string): boolean =>
  SKIP.includes(text.normalize('NFC').toLowerCase().trim());

const NEW_CODE = ['new', 'resend', 'नया', 'नवीन', 'नवा'];

export const wantsNewCode = (text: string): boolean =>
  NEW_CODE.includes(text.normalize('NFC').toLowerCase().trim());
