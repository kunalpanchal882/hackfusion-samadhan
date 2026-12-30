import { z } from 'zod';

const partySchema = z.object({ number: z.string().nullish() }).nullish();

/** Only what we use. Vapi sends much more, adds fields without notice, and sends null for unset. */
const callSchema = z.object({
  id: z.string().min(1).max(100),
  customer: partySchema,
  phoneNumber: partySchema,
});

export const vapiEventSchema = z.object({
  message: z.object({
    type: z.string(),
    call: callSchema,
    customer: partySchema,
    phoneNumber: partySchema,
    status: z.string().nullish(),
    endedReason: z.string().nullish(),
  }),
});
export type VapiEvent = z.output<typeof vapiEventSchema>['message'];

/** A piece of our answer that Vapi wants to hear as raw audio. */
export const vapiSpeechSchema = z.object({
  message: z.object({
    type: z.literal('voice-request'),
    call: callSchema,
    text: z.string().min(1).max(3_500),
    sampleRate: z.union([
      z.literal(8_000),
      z.literal(16_000),
      z.literal(22_050),
      z.literal(24_000),
    ]),
  }),
});
export type VapiSpeech = z.output<typeof vapiSpeechSchema>['message'];

/** The OpenAI chat format, plus the call it belongs to. */
export const vapiTurnSchema = z.object({
  call: callSchema,
  customer: partySchema,
  messages: z.array(
    z.object({
      role: z.string(),
      content: z
        .union([
          z.string(),
          z.array(z.object({ text: z.string().nullish() })),
          z.null(),
        ])
        .optional()
        .transform((content) =>
          Array.isArray(content)
            ? content.map(({ text }) => text ?? '').join(' ')
            : (content ?? ''),
        ),
    }),
  ),
});
export type VapiTurn = z.output<typeof vapiTurnSchema>;

const E164 = /^\+\d{8,15}$/;

/** Null for a hidden number or an internet call. */
export function callerNumber({
  call,
  customer,
}: Pick<VapiTurn, 'call' | 'customer'>): string | null {
  const number = customer?.number ?? call.customer?.number;
  return number && E164.test(number) ? number : null;
}
