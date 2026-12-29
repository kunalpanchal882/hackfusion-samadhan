import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { announceConversation } from '../../case-core/case-events.js';
import type { Turn } from '../domain/transcript.js';
import type { CallOwner } from './live-call.js';

/** Saves calls and what was said, so chat and voice share one conversation. */
@Injectable()
export class CallSessionsService {
  constructor(private readonly prisma: PrismaService) {}

  async open(
    conversationId: string,
    providerCallId: string,
    language: CallOwner['language'],
  ): Promise<string> {
    const call = await this.prisma.callSession.create({
      data: {
        conversationId,
        provider: 'openai-live',
        providerCallId,
        dialedNumber: 'browser',
        status: 'IN_PROGRESS',
        language,
      },
    });
    return call.id;
  }

  async addTranscript(owner: CallOwner, { role, text }: Turn) {
    const citizen = role === 'user';
    await this.prisma.message.create({
      data: {
        conversationId: owner.conversationId,
        callSessionId: owner.callId,
        senderId: citizen ? owner.actor.userId : null,
        role: citizen ? 'CITIZEN' : 'ASSISTANT',
        direction: citizen ? 'INBOUND' : 'OUTBOUND',
        type: 'TRANSCRIPT',
        language: owner.language,
        content: text,
      },
    });
    await announceConversation(
      this.prisma,
      owner.actor.userId,
      owner.conversationId,
    );
  }

  async close(callId: string, reason: string) {
    await this.prisma.callSession.update({
      where: { id: callId },
      data: {
        status: reason === 'connection_lost' ? 'DISCONNECTED' : 'COMPLETED',
        endedAt: new Date(),
      },
    });
  }
}
