import type { Language } from '@hackfusion/shared';
import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Viewer } from '../../cases/decorators/viewer.js';
import { ConversationsService } from '../../cases/services/conversations.service.js';
import { endStatus } from '../domain/call-end.js';

const PROVIDER = 'vapi';

/** A running call, read fresh for every turn. */
export interface Call {
  id: string;
  conversationId: string;
  /** Null until the caller chose a language or clearly spoke one. Then it stays. */
  language: Language | null;
  /** From the caller ID. It never opens an account by itself. */
  phone: string | null;
  /** The citizen once they typed the code. Before that a guest of this call only. */
  viewer: Viewer;
}

@Injectable()
export class CallRecordsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly conversations: ConversationsService,
  ) {}

  /** Vapi may ask twice for one call. The second time nothing is created. */
  async open(providerCallId: string, dialedNumber: string): Promise<void> {
    const key = {
      provider_providerCallId: { provider: PROVIDER, providerCallId },
    };
    if (await this.prisma.callSession.findUnique({ where: key })) return;
    const { conversation } = await this.conversations.start(
      { guestTokenHash: null },
      'MR',
      { origin: 'PHONE_CALL' },
    );
    await this.prisma.callSession.upsert({
      where: key,
      create: {
        provider: PROVIDER,
        providerCallId,
        dialedNumber,
        conversationId: conversation.id,
      },
      update: {},
    });
  }

  async load(providerCallId: string, phone: string | null): Promise<Call> {
    const found = await this.prisma.callSession.findUnique({
      where: {
        provider_providerCallId: { provider: PROVIDER, providerCallId },
      },
      include: { conversation: true },
    });
    if (!found || found.endedAt) throw new NotFoundException('Call not found');
    const { citizenId, guestTokenHash } = found.conversation;
    return {
      id: found.id,
      conversationId: found.conversationId,
      language: found.language,
      phone,
      viewer: citizenId
        ? {
            actor: {
              userId: citizenId,
              sessionId: 'phone',
              role: 'CITIZEN',
              departmentId: null,
            },
          }
        : { guestTokenHash },
    };
  }

  /** Null until the caller chose one. */
  async languageOf(providerCallId: string): Promise<Language | null> {
    const found = await this.prisma.callSession.findUnique({
      where: {
        provider_providerCallId: { provider: PROVIDER, providerCallId },
      },
      select: { language: true },
    });
    return found?.language ?? null;
  }

  async setLanguage(call: Call, language: Language): Promise<Call> {
    await this.prisma.callSession.update({
      where: { id: call.id },
      data: { language },
    });
    await this.conversations.setLanguage(call.conversationId, language);
    return { ...call, language };
  }

  async hasComplaint({ conversationId }: Call): Promise<boolean> {
    const count = await this.prisma.grievanceIdentity.count({
      where: { conversationId },
    });
    return count > 0;
  }

  async allowWhatsApp(call: Call): Promise<void> {
    await this.prisma.callSession.update({
      where: { id: call.id },
      data: { whatsappConsentAt: new Date() },
    });
  }

  /** Repeated and late events change nothing, because an ended call stays ended. */
  async update(
    providerCallId: string,
    status: string,
    endedReason: string | null | undefined,
  ): Promise<void> {
    const ended = status === 'ended';
    if (!ended && status !== 'in-progress') return;
    await this.prisma.callSession.updateMany({
      where: { provider: PROVIDER, providerCallId, endedAt: null },
      data: ended
        ? { status: endStatus(endedReason), endedAt: new Date() }
        : { status: 'IN_PROGRESS' },
    });
  }
}
