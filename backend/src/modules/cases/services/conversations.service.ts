import type {
  addMessageSchema,
  ChatMessage,
  Conversation,
  Language,
} from '@hackfusion/shared';
import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { z } from 'zod';
import { CryptoService } from '../../../common/crypto.service.js';
import type {
  Conversation as ConversationRecord,
  Message,
} from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { conversationScope, type Viewer } from '../decorators/viewer.js';

const RESUME_WITHIN_MS = 24 * 3_600_000;

@Injectable()
export class ConversationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: CryptoService,
  ) {}

  /** A guest keeps one conversation. Asking again returns it, so nothing typed is lost. */
  async start(
    viewer: Viewer,
    language: Language,
  ): Promise<{ conversation: Conversation; guestToken: string | null }> {
    if (viewer.actor) {
      if (viewer.actor.role !== 'CITIZEN') {
        throw new ForbiddenException('Staff cannot start a complaint');
      }
      const created = await this.prisma.conversation.create({
        data: { citizenId: viewer.actor.userId, language },
      });
      return { conversation: toConversation(created), guestToken: null };
    }
    const existing = await this.prisma.conversation.findFirst({
      where: conversationScope(viewer),
    });
    if (existing) {
      return { conversation: toConversation(existing), guestToken: null };
    }
    const guestToken = this.crypto.randomToken();
    const created = await this.prisma.conversation.create({
      data: { language, guestTokenHash: this.crypto.hashToken(guestToken) },
    });
    return { conversation: toConversation(created), guestToken };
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

  async addReply(id: string, replyToId: string, content: string) {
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
      },
    });
  }

  async addMessage(
    viewer: Viewer,
    id: string,
    { content, clientMessageId }: z.output<typeof addMessageSchema>,
  ): Promise<ChatMessage> {
    const { language } = await this.assertOwn(viewer, id);
    const key = {
      provider: 'web',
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
      },
      update: {},
    });
    return toMessage(message);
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
