import type { Language } from '@hackfusion/shared';
import { Injectable } from '@nestjs/common';
import { CryptoService } from '../../../common/crypto.service.js';
import { guessLanguage } from '../../../common/language.js';
import { Prisma, type User } from '../../../generated/prisma/client.js';
import type { InboundWhatsApp } from '../../../integrations/whatsapp/whatsapp.sender.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Actor } from '../../auth/decorators/actor.js';
import type { Viewer } from '../../cases/decorators/viewer.js';
import { ConversationsService } from '../../cases/services/conversations.service.js';
import { HANDOFF_PROVIDER } from './handoff.service.js';

const PROVIDER = 'whatsapp';
const HANDOFF_VALID_MS = 24 * 3_600_000;

const identityOf = (chatId: string) => ({
  provider_externalId: { provider: PROVIDER, externalId: chatId },
});

/** Who is writing, and the conversation their message belongs to. */
export interface Contact {
  chatId: string;
  /** Null when WhatsApp hides it. */
  phone: string | null;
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
   * verified that number with us, on the website, by phone or in this chat. Everyone else is a
   * guest who is asked to verify first. Null for a disabled account.
   */
  async find(message: InboundWhatsApp): Promise<Contact | null> {
    const { chatId, phone } = message;
    const earlier = await this.prisma.channelIdentity.findUnique({
      where: identityOf(chatId),
      include: { user: true },
    });
    // Without a number, the code they typed in this chat says who they are.
    const user = phone
      ? await this.userOf(phone)
      : ((earlier?.verifiedAt && earlier.user) ?? null);
    if (user?.disabledAt) return null;
    const handedOver = phone && (await this.takeHandoff(phone));
    const known = handedOver || earlier?.conversationId || null;
    const contact = user
      ? await this.asCitizen(user, known)
      : await this.asGuest(known, guessLanguage(message.text));
    await this.remember(chatId, user, contact.conversationId);
    return { chatId, phone, ...contact };
  }

  async setLanguage(
    { viewer, conversationId }: Contact,
    language: Language,
  ): Promise<void> {
    await this.conversations.setLanguage(conversationId, language);
    if (viewer.actor) {
      await this.prisma.user.update({
        where: { id: viewer.actor.userId },
        data: { language },
      });
    }
  }

  /** Where this chat is in verifying its number. */
  async verification(chatId: string): Promise<unknown> {
    const found = await this.prisma.channelIdentity.findUnique({
      where: identityOf(chatId),
      select: { verification: true },
    });
    return found?.verification ?? null;
  }

  async setVerification(
    chatId: string,
    verification: Prisma.InputJsonObject,
  ): Promise<void> {
    await this.prisma.channelIdentity.update({
      where: identityOf(chatId),
      data: { verification },
    });
  }

  /** The chat belongs to this citizen from now on. */
  async verified(
    chatId: string,
    user: User,
    name: string | null,
  ): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.channelIdentity.update({
        where: identityOf(chatId),
        data: {
          userId: user.id,
          verifiedAt: new Date(),
          verification: Prisma.DbNull,
        },
      }),
      this.prisma.user.updateMany({
        where: { id: user.id, name: null },
        data: { name },
      }),
    ]);
  }

  private async userOf(phone: string) {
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
      (
        await this.conversations.start(viewer, user.language, {
          origin: 'WHATSAPP',
        })
      ).conversation;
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
      { origin: 'WHATSAPP' },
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
      where: identityOf(chatId),
      create: { provider: PROVIDER, externalId: chatId, ...link },
      update: link,
    });
  }
}
