import {
  ConflictException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { CryptoService } from '../../../common/crypto.service.js';
import { WHATSAPP_TEXT } from '../../../constants/whatsapp-messages.js';
import { WhatsAppSender } from '../../../integrations/whatsapp/whatsapp.sender.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Actor } from '../../auth/decorators/actor.js';
import { ConversationsService } from '../../cases/services/conversations.service.js';

/** Marks a conversation that waits for its owner to write from a phone number. */
export const HANDOFF_PROVIDER = 'whatsapp-handoff';

/** Moves a conversation to WhatsApp. Call it only after the person agreed to be messaged. */
@Injectable()
export class HandoffService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: CryptoService,
    private readonly conversations: ConversationsService,
    private readonly whatsapp: WhatsAppSender,
  ) {}

  /** For a signed-in citizen, always to their own verified number. */
  async fromWeb(actor: Actor, conversationId: string): Promise<void> {
    await this.conversations.get({ actor }, conversationId);
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: actor.userId },
      select: { phone: true, phoneVerifiedAt: true },
    });
    if (!user.phone || !user.phoneVerifiedAt) {
      throw new ConflictException('Verify your phone first');
    }
    await this.move(conversationId, user.phone);
  }

  /** The first message from this number continues the conversation. */
  async move(conversationId: string, phone: string): Promise<void> {
    if (!this.whatsapp.available) {
      throw new ServiceUnavailableException('WhatsApp is not available now');
    }
    const externalId = this.crypto.keyedHash('phone', phone);
    await this.prisma.channelIdentity.upsert({
      where: {
        provider_externalId: { provider: HANDOFF_PROVIDER, externalId },
      },
      create: { provider: HANDOFF_PROVIDER, externalId, conversationId },
      update: { conversationId, updatedAt: new Date() },
    });
    // Makes it the newest one, so it is the conversation that continues.
    const { language } = await this.prisma.conversation.update({
      where: { id: conversationId },
      data: { updatedAt: new Date() },
      select: { language: true },
    });
    try {
      await this.whatsapp.send({
        to: phone,
        body: WHATSAPP_TEXT[language].handoff,
      });
    } catch {
      throw new ServiceUnavailableException(
        'The WhatsApp message could not be sent. Try again shortly.',
      );
    }
  }
}
