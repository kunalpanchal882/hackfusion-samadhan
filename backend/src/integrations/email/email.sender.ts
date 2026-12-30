import { Logger } from '@nestjs/common';
import type { Env } from '../../config/env.js';
import {
  type EmailContent,
  templateParams,
  toPlainText,
} from './email-content.js';

export type EmailMessage = EmailContent & { to: string };

export abstract class EmailSender {
  abstract send(email: EmailMessage): Promise<void>;
}

/** Prints the message, including reset links. `parseEnv` refuses it in production. */
export class MockEmailSender extends EmailSender {
  private readonly logger = new Logger('MockEmail');

  send(email: EmailMessage) {
    this.logger.log(`To ${email.to}: ${email.subject}\n${toPlainText(email)}`);
    return Promise.resolve();
  }
}

const MIN_INTERVAL_MS = 1_100;

/**
 * Every email uses one template, docs/emailjs-template.html, which shows only the parts it gets.
 * EmailJS accepts one request per second, so sends are queued.
 */
export class EmailJsSender extends EmailSender {
  private queue: Promise<unknown> = Promise.resolve();
  private lastSentAt = 0;

  constructor(private readonly env: Env) {
    super();
  }

  send(email: EmailMessage): Promise<void> {
    const result = this.queue.then(() => this.post(email));
    this.queue = result.catch(() => undefined);
    return result;
  }

  private async post(email: EmailMessage) {
    const wait = this.lastSentAt + MIN_INTERVAL_MS - Date.now();
    if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
    this.lastSentAt = Date.now();

    const response = await fetch(
      'https://api.emailjs.com/api/v1.0/email/send',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          service_id: this.env.EMAILJS_SERVICE_ID,
          template_id: this.env.EMAILJS_TEMPLATE_ID,
          user_id: this.env.EMAILJS_PUBLIC_KEY,
          accessToken: this.env.EMAILJS_PRIVATE_KEY,
          template_params: { to_email: email.to, ...templateParams(email) },
        }),
        signal: AbortSignal.timeout(10_000),
      },
    );
    if (!response.ok) {
      throw new Error(`EmailJS rejected the email (HTTP ${response.status})`);
    }
  }
}
