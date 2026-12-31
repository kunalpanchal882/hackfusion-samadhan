import { z } from 'zod';

const envSchema = z
  .object({
    NODE_ENV: z
      .enum(['development', 'test', 'production'])
      .default('development'),
    PORT: z.coerce.number().int().positive().default(3001),
    DATABASE_URL: z.string().min(1),
    /** Public address of this server, without a path. */
    API_URL: z.url().default('http://localhost:3001'),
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

    /** For a demo: an admin can shift case deadlines, and staff can fill in votes on a hidden name. */
    DEMO_CLOCK: z.stringbool().default(false),

    /** Where uploaded evidence is kept. Private in both cases. */
    STORAGE_DRIVER: z.enum(['local', 'r2']).default('local'),
    UPLOAD_DIR: z.string().default('./uploads'),
    R2_ACCOUNT_ID: z.string().optional(),
    R2_BUCKET: z.string().optional(),
    R2_ACCESS_KEY_ID: z.string().optional(),
    R2_SECRET_ACCESS_KEY: z.string().optional(),

    SMS_DRIVER: z.enum(['mock', 'twilio']).default('mock'),
    TWILIO_ACCOUNT_SID: z.string().optional(),
    TWILIO_API_KEY: z.string().optional(),
    TWILIO_API_SECRET: z.string().optional(),
    TWILIO_FROM: z.string().optional(),
    TWILIO_MESSAGING_SERVICE_SID: z.string().optional(),

    /** `off` hides the channel. `baileys` uses an account that an admin links with a QR code. */
    WHATSAPP_DRIVER: z.enum(['off', 'mock', 'baileys']).default('mock'),

    /** Lets Vapi reach us for phone calls. Without it there is no phone channel. */
    VAPI_WEBHOOK_SECRET: z.string().min(32).optional(),
    /**
     * Who speaks in phone calls. `sarvam` has a voice per language, but the sound passes our server.
     * `live` is LIVE_MODEL, which listens while it speaks but has no Marathi voice.
     */
    PHONE_VOICE_SOURCE: z
      .enum(['cartesia', 'sarvam', 'azure', 'live'])
      .default('cartesia'),
    /** For `sarvam`. Without it, and when it fails, PHONE_VOICE speaks. */
    SARVAM_API_KEY: z.string().optional(),
    /** Azure voice, the backup. It must read Marathi, Hindi and English. */
    PHONE_VOICE: z.string().default('mr-IN-AarohiNeural'),

    /** Provider and models for chat and case sorting. Embeddings always use Gemini. */
    AGENT_PROVIDER: z.enum(['openai', 'google', 'anthropic']).default('openai'),
    AGENT_MODEL: z.string().default('gpt-6.2-sol'),
    /** How long AGENT_MODEL thinks before it answers. */
    AGENT_REASONING: z.enum(['low', 'medium', 'high']).default('medium'),
    AGENT_FAST_MODEL: z.string().default('gpt-6-luna'),
    OPENAI_API_KEY: z.string().optional(),
    GEMINI_API_KEY: z.string().optional(),
    ANTHROPIC_API_KEY: z.string().optional(),
    /** Full-duplex browser voice. Uses OPENAI_API_KEY. */
    LIVE_MODEL: z.string().default('gpt-live-1.2'),
    LIVE_VOICE: z.string().default('marin'),

    /** Traces of agent runs. They carry facts and reasons, but no complaint text. */
    LANGFUSE_PUBLIC_KEY: z.string().optional(),
    LANGFUSE_SECRET_KEY: z.string().optional(),
    LANGFUSE_BASE_URL: z.url().default('https://cloud.langfuse.com'),
    /** Lets anyone with a link open a trace. A trace that was public stays public. */
    LANGFUSE_PUBLIC_TRACES: z.stringbool().default(false),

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
    if (env.STORAGE_DRIVER === 'r2') {
      requireKeys(
        [
          'R2_ACCOUNT_ID',
          'R2_BUCKET',
          'R2_ACCESS_KEY_ID',
          'R2_SECRET_ACCESS_KEY',
        ],
        'STORAGE_DRIVER=r2',
      );
    }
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
    if (
      env.AGENT_PROVIDER !== 'openai' &&
      [env.AGENT_MODEL, env.AGENT_FAST_MODEL].some((m) => m.startsWith('gpt-'))
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['AGENT_MODEL'],
        message: `Set AGENT_MODEL and AGENT_FAST_MODEL for ${env.AGENT_PROVIDER}`,
      });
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
