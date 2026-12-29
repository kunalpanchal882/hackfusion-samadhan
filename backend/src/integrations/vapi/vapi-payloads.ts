import { z } from 'zod';

/** Only what we use. Vapi sends much more, and adds fields without notice. */
const callSchema = z.object({
  id: z.string().min(1).max(100),
  customer: z.object({ number: z.string().optional() }).optional(),
  phoneNumber: z.object({ number: z.string().optional() }).optional(),
});

export const vapiEventSchema = z.object({
  message: z.object({
    type: z.string(),
    call: callSchema,
    customer: z.object({ number: z.string().optional() }).optional(),
    phoneNumber: z.object({ number: z.string().optional() }).optional(),
    status: z.string().optional(),
    endedReason: z.string().optional(),
  }),
});
export type VapiEvent = z.output<typeof vapiEventSchema>['message'];

/** The OpenAI chat format, plus the call it belongs to. */
export const vapiTurnSchema = z.object({
  call: callSchema,
  customer: z.object({ number: z.string().optional() }).optional(),
  messages: z.array(
    z.object({
      role: z.string(),
      content: z
        .union([
          z.string(),
          z.array(z.object({ text: z.string().optional() })),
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
