import type { Language } from '@hackfusion/shared';
import { Injectable } from '@nestjs/common';
import { CryptoService } from '../../../common/crypto.service.js';
import type { User } from '../../../generated/prisma/client.js';
import type { InboundWhatsApp } from '../../../integrations/whatsapp/whatsapp.sender.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Actor } from '../../auth/decorators/actor.js';
import type { Viewer } from '../../cases/decorators/viewer.js';
import { ConversationsService } from '../../cases/services/conversations.service.js';
import { guessLanguage } from '../domain/commands.js';
import { HANDOFF_PROVIDER } from './handoff.service.js';

const PROVIDER = 'whatsapp';
const HANDOFF_VALID_MS = 24 * 3_600_000;

/** Who is writing, and the conversation their message belongs to. */
export interface Contact {
  chatId: string;
  viewer: Viewer;
  conversationId: string;
  language: Language;
}

@Injectable()
export class ContactsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: CryptoService,
    private readonly conversations: ConversationsService,
  ) {}

  /**
   * WhatsApp has checked the sender's number. It opens an account only if the citizen has also
   * verified that number with us. Everyone else gets a guest conversation of their own. Null for
   * a disabled account.
   */
  async find(message: InboundWhatsApp): Promise<Contact | null> {
    const { chatId, phone } = message;
    const user = await this.userOf(phone);
    if (user?.disabledAt) return null;
    const earlier = await this.prisma.channelIdentity.findUnique({
      where: {
        provider_externalId: { provider: PROVIDER, externalId: chatId },
      },
      select: { conversationId: true },
    });
    const handedOver = phone && (await this.takeHandoff(phone));
    const known = handedOver || earlier?.conversationId || null;
    const contact = user
      ? await this.asCitizen(user, known)
      : await this.asGuest(known, guessLanguage(message.text));
    await this.remember(chatId, user, contact.conversationId);
    return { chatId, ...contact };
  }

  async setLanguage(
    { viewer, conversationId }: Contact,
    language: Language,
  ): Promise<void> {
    await this.prisma.conversation.update({
      where: { id: conversationId },
      data: { language },
    });
    if (viewer.actor) {
      await this.prisma.user.update({
        where: { id: viewer.actor.userId },
        data: { language },
      });
    }
  }

  private async userOf(phone: string | null) {
    if (!phone) return null;
    const user = await this.prisma.user.findUnique({ where: { phone } });
    // A phone number must never open a staff account.
    return user?.role === 'CITIZEN' && user.phoneVerifiedAt ? user : null;
  }

  private async asCitizen(user: User, known: string | null) {
    const actor: Actor = {
      userId: user.id,
      sessionId: PROVIDER,
      role: user.role,
      departmentId: null,
    };
    // They started before verifying their phone. The draft is theirs now.
    if (known) await this.conversations.claim({ id: known }, user.id);
    const viewer = { actor };
    const conversation =
      (await this.conversations.current(viewer)) ??
      (await this.conversations.start(viewer, user.language, 'WHATSAPP'))
        .conversation;
    return {
      viewer,
      conversationId: conversation.id,
      language: conversation.language,
    };
  }

  private async asGuest(known: string | null, language: Language) {
    const open =
      known &&
      (await this.prisma.conversation.findFirst({
        where: { id: known, citizenId: null, guestTokenHash: { not: null } },
      }));
    if (open) {
      return {
        viewer: { guestTokenHash: open.guestTokenHash },
        conversationId: open.id,
        language: open.language,
      };
    }
    const { conversation, guestToken } = await this.conversations.start(
      { guestTokenHash: null },
      language,
      'WHATSAPP',
    );
    return {
      viewer: { guestTokenHash: this.crypto.hashToken(guestToken!) },
      conversationId: conversation.id,
      language,
    };
  }

  /** A caller asked to go on here. Works once, and only from the number they gave. */
  private async takeHandoff(phone: string): Promise<string | null> {
    const externalId = this.crypto.keyedHash('phone', phone);
    const waiting = await this.prisma.channelIdentity.findUnique({
      where: {
        provider_externalId: { provider: HANDOFF_PROVIDER, externalId },
      },
    });
    if (!waiting) return null;
    await this.prisma.channelIdentity.delete({ where: { id: waiting.id } });
    const fresh = waiting.updatedAt.getTime() > Date.now() - HANDOFF_VALID_MS;
    return fresh ? waiting.conversationId : null;
  }

  private async remember(
    chatId: string,
    user: User | null,
    conversationId: string,
  ) {
    const link = {
      userId: user?.id ?? null,
      verifiedAt: user ? new Date() : null,
      conversationId,
    };
    await this.prisma.channelIdentity.upsert({
      where: {
        provider_externalId: { provider: PROVIDER, externalId: chatId },
      },
      create: { provider: PROVIDER, externalId: chatId, ...link },
      update: link,
    });
  }
}
