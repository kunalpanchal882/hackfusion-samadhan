import { randomUUID } from 'node:crypto';
import type { WhatsAppLink } from '@hackfusion/shared';
import {
  type InboundHandler,
  type InboundWhatsApp,
  type WhatsAppMessage,
  WhatsAppSender,
} from '../src/integrations/whatsapp/whatsapp.sender.js';

/** A linked account in memory. Tests read what was sent and play the person who writes. */
export class FakeWhatsApp extends WhatsAppSender {
  readonly sent: (WhatsAppMessage & { id: string })[] = [];
  state: WhatsAppLink['state'] = 'connected';
  private handler: InboundHandler | null = null;
  private lost: (() => Promise<void>) | null = null;

  get available() {
    return this.state === 'connected';
  }

  send(message: WhatsAppMessage) {
    const id = randomUUID();
    this.sent.push({ ...message, id });
    return Promise.resolve({ providerMessageId: id });
  }

  status(): WhatsAppLink {
    return { state: this.state, qr: null, phone: null, problem: null };
  }

  link() {
    this.state = 'scan';
    return Promise.resolve();
  }

  unlink() {
    this.state = 'unlinked';
    return Promise.resolve();
  }

  onMessage(handler: InboundHandler) {
    this.handler = handler;
  }

  onLost(handler: () => Promise<void>) {
    this.lost = handler;
  }

  async lose() {
    this.state = 'unlinked';
    await this.lost?.();
  }

  /** Resolves once the message is answered. */
  async receive(
    phone: string,
    text: string | null,
    extra: Partial<InboundWhatsApp> = {},
  ) {
    await this.handler!({
      id: randomUUID(),
      chatId: `${phone.slice(1)}@s.whatsapp.net`,
      phone,
      text,
      quotedId: null,
      location: null,
      file: null,
      ...extra,
    });
  }
}
