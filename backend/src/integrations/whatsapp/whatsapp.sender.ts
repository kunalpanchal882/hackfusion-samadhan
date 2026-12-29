import type { WhatsAppLink } from '@hackfusion/shared';
import { Logger } from '@nestjs/common';

export interface WhatsAppMessage {
  /** E.164 phone number, or the `chatId` of a message that is being answered. */
  to: string;
  body: string;
}

export interface WhatsAppFile {
  name: string;
  voiceNote: boolean;
  sizeBytes: number;
  download(): Promise<Buffer>;
}

export interface InboundWhatsApp {
  /** Unique only together with `chatId`. */
  id: string;
  /** Stable ID of the person. WhatsApp may hide their number behind it. */
  chatId: string;
  /** E.164, or null when WhatsApp did not share it. */
  phone: string | null;
  text: string | null;
  /** The message of ours that they answered with "reply". */
  quotedId: string | null;
  location: { latitude: number; longitude: number; name: string | null } | null;
  file: WhatsAppFile | null;
}

export type InboundHandler = (message: InboundWhatsApp) => Promise<void>;

export abstract class WhatsAppSender {
  /** False while no account is linked. The channel is then not offered to citizens. */
  abstract readonly available: boolean;
  abstract send(
    message: WhatsAppMessage,
  ): Promise<{ providerMessageId: string }>;
  abstract status(): WhatsAppLink;
  /** Starts linking. The code to scan appears in `status`. */
  abstract link(): Promise<void>;
  abstract unlink(): Promise<void>;
  /** One handler for private messages from people. Our own and group messages never arrive here. */
  abstract onMessage(handler: InboundHandler): void;
  /** Called when the account stops working and a person must link it again. */
  abstract onLost(handler: () => Promise<void>): void;
}

abstract class UnlinkedSender extends WhatsAppSender {
  link(): Promise<void> {
    return Promise.resolve();
  }
  unlink(): Promise<void> {
    return Promise.resolve();
  }
  onMessage() {}
  onLost() {}
}

/** Prints the message. `parseEnv` refuses it in production. */
export class MockWhatsAppSender extends UnlinkedSender {
  readonly available = true;
  private readonly logger = new Logger('MockWhatsApp');

  send({ to, body }: WhatsAppMessage) {
    this.logger.log(`To ${to}: ${body}`);
    return Promise.resolve({ providerMessageId: `mock-${Date.now()}` });
  }

  status(): WhatsAppLink {
    return { state: 'mock', qr: null, phone: null, problem: null };
  }
}

export class DisabledWhatsAppSender extends UnlinkedSender {
  readonly available = false;

  send(): Promise<never> {
    return Promise.reject(new Error('WhatsApp is not connected'));
  }

  status(): WhatsAppLink {
    return { state: 'off', qr: null, phone: null, problem: null };
  }
}
