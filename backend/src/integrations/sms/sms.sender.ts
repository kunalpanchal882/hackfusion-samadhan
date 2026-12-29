import { Logger } from '@nestjs/common';
import type { Env } from '../../config/env.js';

export interface SmsMessage {
  to: string;
  body: string;
}

export abstract class SmsSender {
  /** Resolves once the provider accepts the message. */
  abstract send(message: SmsMessage): Promise<{ providerMessageId: string }>;
}

/** Prints the message, including codes. `parseEnv` refuses it in production. */
export class MockSmsSender extends SmsSender {
  private readonly logger = new Logger('MockSms');

  send({ to, body }: SmsMessage) {
    this.logger.log(`To ${to}: ${body}`);
    return Promise.resolve({ providerMessageId: `mock-${Date.now()}` });
  }
}

export class TwilioSmsSender extends SmsSender {
  constructor(private readonly env: Env) {
    super();
  }

  async send({ to, body }: SmsMessage) {
    const { env } = this;
    const form = new URLSearchParams({ To: to, Body: body });
    if (env.TWILIO_MESSAGING_SERVICE_SID) {
      form.set('MessagingServiceSid', env.TWILIO_MESSAGING_SERVICE_SID);
    } else {
      form.set('From', env.TWILIO_FROM!);
    }
    const credentials = Buffer.from(
      `${env.TWILIO_API_KEY}:${env.TWILIO_API_SECRET}`,
    ).toString('base64');
    const response = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${env.TWILIO_ACCOUNT_SID}/Messages.json`,
      {
        method: 'POST',
        headers: { Authorization: `Basic ${credentials}` },
        body: form,
        signal: AbortSignal.timeout(10_000),
      },
    );
    const result = (await response.json().catch(() => null)) as {
      sid?: string;
      code?: number;
    } | null;
    if (!response.ok || !result?.sid) {
      // Twilio's error text can repeat the phone number, so keep only the codes.
      throw new Error(
        `Twilio rejected the SMS (HTTP ${response.status}, code ${result?.code ?? 'unknown'})`,
      );
    }
    return { providerMessageId: result.sid };
  }
}
