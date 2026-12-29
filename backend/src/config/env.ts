import { z } from 'zod';

const envSchema = z
  .object({
    NODE_ENV: z
      .enum(['development', 'test', 'production'])
      .default('development'),
    PORT: z.coerce.number().int().positive().default(3001),
    DATABASE_URL: z.string().min(1),
    FRONTEND_URL: z.url().default('http://localhost:3000'),
    AUTH_SECRET: z.string().min(32),
    /** Comma-separated dialling prefixes allowed to receive codes. Limits SMS fraud. */
    OTP_ALLOWED_PREFIXES: z
      .string()
      .default('+91')
      .transform((value) => value.split(',').map((prefix) => prefix.trim()))
      .refine(
        (prefixes) => prefixes.every((prefix) => /^\+\d+$/.test(prefix)),
        'Use prefixes such as +91,+1',
      ),

    /** Lets an admin shift case deadlines for a demo. */
    DEMO_CLOCK: z.stringbool().default(false),

    /** Private folder for uploaded evidence. Never serve it directly. */
    UPLOAD_DIR: z.string().default('./uploads'),

    SMS_DRIVER: z.enum(['mock', 'twilio']).default('mock'),
    TWILIO_ACCOUNT_SID: z.string().optional(),
    TWILIO_API_KEY: z.string().optional(),
    TWILIO_API_SECRET: z.string().optional(),
    TWILIO_FROM: z.string().optional(),
    TWILIO_MESSAGING_SERVICE_SID: z.string().optional(),

    /** `off` hides the channel. The real connection comes with the WhatsApp phase. */
    WHATSAPP_DRIVER: z.enum(['off', 'mock']).default('mock'),

    EMAIL_DRIVER: z.enum(['mock', 'emailjs']).default('mock'),
    EMAILJS_SERVICE_ID: z.string().optional(),
    EMAILJS_TEMPLATE_ID: z.string().optional(),
    EMAILJS_PUBLIC_KEY: z.string().optional(),
    EMAILJS_PRIVATE_KEY: z.string().optional(),
  })
  .superRefine((env, ctx) => {
    const requireKeys = (keys: (keyof typeof env)[], driver: string) => {
      for (const key of keys) {
        if (!env[key]) {
          ctx.addIssue({
            code: 'custom',
            path: [key],
            message: `Required when ${driver}`,
          });
        }
      }
    };
    if (env.SMS_DRIVER === 'twilio') {
      requireKeys(
        ['TWILIO_ACCOUNT_SID', 'TWILIO_API_KEY', 'TWILIO_API_SECRET'],
        'SMS_DRIVER=twilio',
      );
      if (!env.TWILIO_FROM && !env.TWILIO_MESSAGING_SERVICE_SID) {
        ctx.addIssue({
          code: 'custom',
          path: ['TWILIO_FROM'],
          message: 'Set TWILIO_FROM or TWILIO_MESSAGING_SERVICE_SID',
        });
      }
    }
    if (env.EMAIL_DRIVER === 'emailjs') {
      requireKeys(
        [
          'EMAILJS_SERVICE_ID',
          'EMAILJS_TEMPLATE_ID',
          'EMAILJS_PUBLIC_KEY',
          'EMAILJS_PRIVATE_KEY',
        ],
        'EMAIL_DRIVER=emailjs',
      );
    }
    // The mock drivers print sign-in codes and reset links to the log.
    if (env.NODE_ENV === 'production') {
      for (const key of [
        'SMS_DRIVER',
        'EMAIL_DRIVER',
        'WHATSAPP_DRIVER',
      ] as const) {
        if (env[key] === 'mock') {
          ctx.addIssue({
            code: 'custom',
            path: [key],
            message: 'The mock driver is not allowed in production',
          });
        }
      }
    }
  });

export type Env = z.output<typeof envSchema>;

/** Throws one readable error that names every invalid variable, never its value. */
export function parseEnv(source: NodeJS.ProcessEnv): Env {
  const present = Object.fromEntries(
    Object.entries(source).filter(([, value]) => value !== ''),
  );
  const result = envSchema.safeParse(present);
  if (!result.success) {
    const problems = result.error.issues.map(
      (issue) => `  ${issue.path.join('.')}: ${issue.message}`,
    );
    throw new Error(
      `Invalid environment. See .env.example.\n${problems.join('\n')}`,
    );
  }
  return result.data;
}
