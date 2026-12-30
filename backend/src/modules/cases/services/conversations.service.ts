import type {
  addMessageSchema,
  ChatMessage,
  Conversation,
  Language,
  OpenConversation,
} from '@hackfusion/shared';
import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { z } from 'zod';
import { isPrismaError } from '../../../common/errors.js';
import { CryptoService } from '../../../common/crypto.service.js';
import type {
  CommunicationChannel as Channel,
  Conversation as ConversationRecord,
  Message,
  MessageType,
  Prisma,
} from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { conversationScope, type Viewer } from '../decorators/viewer.js';

/** Where a message came in or went out, when that is not the website. */
export interface MessageOrigin {
  channel: Channel;
  type?: MessageType;
  callSessionId?: string;
}

const RESUME_WITHIN_MS = 24 * 3_600_000;

@Injectable()
export class ConversationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: CryptoService,
  ) {}

  /**
   * With an `id` this starts that new conversation, and a retry returns it. A guest holds one
   * conversation at a time, so it is replaced only when no complaint would be lost.
   */
  async start(
    viewer: Viewer,
    language: Language,
    { id, origin = 'WEB' }: { id?: string; origin?: Channel } = {},
  ): Promise<{ conversation: Conversation; guestToken: string | null }> {
    const started = id ? await this.find(viewer, { id }) : null;
    if (started) return { conversation: started, guestToken: null };
    if (viewer.actor) {
      if (viewer.actor.role !== 'CITIZEN') {
        throw new ForbiddenException('Staff cannot start a complaint');
      }
      const created = await this.create({
        id,
        citizenId: viewer.actor.userId,
        language,
        origin,
      });
      return { conversation: toConversation(created), guestToken: null };
    }
    const existing = await this.prisma.conversation.findFirst({
      where: conversationScope(viewer),
    });
    if (existing && !(id && (await this.isReplaceable(existing.id)))) {
      return { conversation: toConversation(existing), guestToken: null };
    }
    const guestToken = this.crypto.randomToken();
    const created = await this.create({
      id,
      language,
      origin,
      guestTokenHash: this.crypto.hashToken(guestToken),
    });
    return { conversation: toConversation(created), guestToken };
  }

  async find(
    viewer: Viewer,
    { id, caseId }: OpenConversation,
  ): Promise<Conversation | null> {
    const found = await this.prisma.conversation.findFirst({
      where: {
        AND: [
          conversationScope(viewer),
          {
            id,
            tickets: caseId ? { some: { grievanceId: caseId } } : undefined,
          },
        ],
      },
    });
    return found && toConversation(found);
  }

  async list(citizenId: string): Promise<Conversation[]> {
    const items = await this.prisma.conversation.findMany({
      where: { citizenId },
      orderBy: { updatedAt: 'desc' },
      take: 50,
    });
    return items.map(toConversation);
  }

  /**
   * The conversation to continue: the newest one with an unsent draft, or a recent one that has no
   * complaint yet. A finished complaint starts a new conversation.
   */
  async current(viewer: Viewer): Promise<Conversation | null> {
    const found = await this.prisma.conversation.findFirst({
      where: {
        ...conversationScope(viewer),
        OR: [
          { tickets: { some: { grievance: { status: 'DRAFT' } } } },
          {
            tickets: { none: {} },
            updatedAt: { gt: new Date(Date.now() - RESUME_WITHIN_MS) },
          },
        ],
      },
      orderBy: { updatedAt: 'desc' },
    });
    return found && toConversation(found);
  }

  async messages(viewer: Viewer, id: string): Promise<ChatMessage[]> {
    await this.assertOwn(viewer, id);
    const latest = await this.prisma.message.findMany({
      where: { conversationId: id },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: 200,
    });
    return latest.reverse().map(toMessage);
  }

  async get(viewer: Viewer, id: string): Promise<Conversation> {
    return toConversation(await this.assertOwn(viewer, id));
  }

  /** Text of the assistant's answer to one message, if it was already written. */
  async replyTo(messageId: string): Promise<string | null> {
    const reply = await this.prisma.message.findFirst({
      where: { replyToId: messageId, role: 'ASSISTANT' },
      select: { content: true },
    });
    return reply?.content ?? null;
  }

  /** Gives an unclaimed conversation to a verified citizen. Does nothing once someone owns it. */
  async claim(
    which: { id: string } | { guestTokenHash: string },
    citizenId: string,
  ): Promise<void> {
    await this.prisma.conversation.updateMany({
      where: { ...which, citizenId: null },
      data: { citizenId, guestTokenHash: null },
    });
  }

  async setLanguage(id: string, language: Language): Promise<void> {
    await this.prisma.conversation.update({
      where: { id },
      data: { language },
    });
  }

  async addReply(
    id: string,
    replyToId: string,
    content: string,
    origin: MessageOrigin = { channel: 'WEB' },
  ) {
    const { language } = await this.prisma.conversation.update({
      where: { id },
      data: { updatedAt: new Date() },
    });
    await this.prisma.message.create({
      data: {
        conversationId: id,
        replyToId,
        role: 'ASSISTANT',
        direction: 'OUTBOUND',
        language,
        content,
        ...origin,
      },
    });
  }

  async addMessage(
    viewer: Viewer,
    id: string,
    { content, clientMessageId }: z.output<typeof addMessageSchema>,
    origin: MessageOrigin = { channel: 'WEB' },
  ): Promise<ChatMessage> {
    const { language } = await this.assertOwn(viewer, id);
    const key = {
      provider: origin.channel.toLowerCase(),
      // Scoped to the conversation, so one device's ID can never match another's message.
      providerMessageId: `${id}:${clientMessageId}`,
    };
    const message = await this.prisma.message.upsert({
      where: { provider_providerMessageId: key },
      create: {
        ...key,
        conversationId: id,
        senderId: viewer.actor?.userId,
        role: 'CITIZEN',
        direction: 'INBOUND',
        language,
        content,
        ...origin,
      },
      update: {},
    });
    return toMessage(message);
  }

  private async create(
    data: Prisma.ConversationUncheckedCreateInput,
  ): Promise<ConversationRecord> {
    try {
      return await this.prisma.conversation.create({ data });
    } catch (error) {
      // The ID belongs to someone else, for example after signing out on a shared computer.
      if (!data.id || !isPrismaError(error, 'P2002')) throw error;
      return this.prisma.conversation.create({
        data: { ...data, id: undefined },
      });
    }
  }

  private async isReplaceable(id: string): Promise<boolean> {
    const complaints = await this.prisma.grievanceIdentity.count({
      where: {
        conversationId: id,
        grievance: { status: { not: 'CANCELLED' } },
      },
    });
    return complaints === 0;
  }

  private async assertOwn(viewer: Viewer, id: string) {
    const found = await this.prisma.conversation.findFirst({
      where: { id, ...conversationScope(viewer) },
    });
    if (!found) throw new NotFoundException('Conversation not found');
    return found;
  }
}

const toConversation = (item: ConversationRecord): Conversation => ({
  id: item.id,
  language: item.language,
  createdAt: item.createdAt.toISOString(),
});

const toMessage = (item: Message): ChatMessage => ({
  id: item.id,
  role: item.role,
  content: item.content,
  createdAt: item.createdAt.toISOString(),
});
