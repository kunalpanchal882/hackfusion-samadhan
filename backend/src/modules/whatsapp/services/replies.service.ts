import { Inject, Injectable } from '@nestjs/common';
import { fill } from '../../../common/fill.js';
import { ENV } from '../../../config/config.module.js';
import type { Env } from '../../../config/env.js';
import {
  WHATSAPP_TEXT,
  type WhatsAppText,
} from '../../../constants/whatsapp-messages.js';
import { WhatsAppSender } from '../../../integrations/whatsapp/whatsapp.sender.js';
import { ConversationsService } from '../../cases/services/conversations.service.js';
import type { Contact } from './contacts.service.js';

/** Writes to a person in their language. */
@Injectable()
export class RepliesService {
  constructor(
    private readonly whatsapp: WhatsAppSender,
    private readonly conversations: ConversationsService,
    @Inject(ENV) private readonly env: Env,
  ) {}

  text(
    { language }: Contact,
    name: keyof WhatsAppText,
    values: Record<string, string> = {},
  ): string {
    return fill(WHATSAPP_TEXT[language][name], values);
  }

  link(path: string, query: Record<string, string> = {}): string {
    const url = new URL(path, this.env.FRONTEND_URL);
    for (const [name, value] of Object.entries(query)) {
      url.searchParams.set(name, value);
    }
    return url.href;
  }

  send({ chatId }: Contact, body: string) {
    return this.whatsapp.send({ to: chatId, body });
  }

  /** Also keeps the answer in the conversation, so the website and the assistant know it. */
  async answer(contact: Contact, questionId: string, body: string) {
    await this.conversations.addReply(
      contact.conversationId,
      questionId,
      body,
      { channel: 'WHATSAPP' },
    );
    await this.send(contact, body);
  }
}
