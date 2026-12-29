import { Logger } from '@nestjs/common';

export interface WhatsAppMessage {
  /** E.164 phone number. */
  to: string;
  body: string;
}

export abstract class WhatsAppSender {
  /** False while no account is linked. The channel is then not offered to citizens. */
  abstract readonly available: boolean;
  abstract send(
    message: WhatsAppMessage,
  ): Promise<{ providerMessageId: string }>;
}

/** Prints the message. `parseEnv` refuses it in production. */
export class MockWhatsAppSender extends WhatsAppSender {
  readonly available = true;
  private readonly logger = new Logger('MockWhatsApp');

  send({ to, body }: WhatsAppMessage) {
    this.logger.log(`To ${to}: ${body}`);
    return Promise.resolve({ providerMessageId: `mock-${Date.now()}` });
  }
}

export class DisabledWhatsAppSender extends WhatsAppSender {
  readonly available = false;

  send(): Promise<never> {
    return Promise.reject(new Error('WhatsApp is not connected'));
  }
}
