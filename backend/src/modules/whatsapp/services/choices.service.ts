import { ConflictException, Injectable } from '@nestjs/common';
import { RESOLUTION_TOPICS } from '../../../constants/notifications/topics.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Actor } from '../../auth/decorators/actor.js';
import { ConversationsService } from '../../cases/services/conversations.service.js';
import { ResolutionsService } from '../../cases/services/resolutions.service.js';
import { matchAnswer, type Waiting } from '../domain/waiting.js';
import type { Contact } from './contacts.service.js';
import { RepliesService } from './replies.service.js';
import { ReviewsService } from './reviews.service.js';

type ResolutionQuestion = Extract<Waiting, { kind: 'resolution' }>;

/** Finds what a bare number answers. */
@Injectable()
export class ChoicesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly conversations: ConversationsService,
    private readonly resolutions: ResolutionsService,
    private readonly reviews: ReviewsService,
    private readonly replies: RepliesService,
  ) {}

  /** False when nothing waits for a number. The text then goes to the assistant. */
  async answer(
    contact: Contact,
    choice: 1 | 2 | 3,
    message: { id: string; text: string; quotedId: string | null },
  ): Promise<boolean> {
    const { actor } = contact.viewer;
    const quoted = message.quotedId && this.reviews.keyOf(message.quotedId);
    const found = matchAnswer(
      [
        ...(await this.reviews.waiting(contact)),
        ...(actor ? await this.openResolutions(actor.userId) : []),
      ],
      quoted,
      await this.assistantSpokeAt(contact.conversationId),
    );
    if (!found && !(quoted && (await this.isPast(quoted, contact, message)))) {
      return false;
    }
    if (found && found !== 'unclear') {
      if (found.kind === 'resolution' && choice === 3) return false;
    }
    const { id: messageId } = await this.conversations.addMessage(
      contact.viewer,
      contact.conversationId,
      { content: message.text, clientMessageId: message.id },
      { channel: 'WHATSAPP' },
    );
    if (!found || found === 'unclear') {
      const text = found === 'unclear' ? 'whichOne' : 'alreadyDone';
      // Not saved: a saved answer would make every waiting question look older than the talk.
      await this.replies.send(contact, this.replies.text(contact, text));
    } else if (found.kind === 'review') {
      await this.reviews.act(contact, found, choice, messageId);
    } else if (actor) {
      await this.respond(contact, actor, found, choice, messageId);
    }
    return true;
  }

  private async respond(
    contact: Contact,
    actor: Actor,
    question: ResolutionQuestion,
    choice: 1 | 2 | 3,
    messageId: string,
  ) {
    const accepted = choice === 1;
    let text: 'accepted' | 'disputed' | 'alreadyDone';
    try {
      await this.resolutions.respond(actor, question.grievanceId, {
        resolutionId: question.resolutionId,
        response: accepted ? 'CONFIRM' : 'DISPUTE',
      });
      text = accepted ? 'accepted' : 'disputed';
    } catch (error) {
      if (!(error instanceof ConflictException)) throw error;
      text = 'alreadyDone';
    }
    await this.replies.answer(
      contact,
      messageId,
      this.replies.text(contact, text, { ref: question.reference }),
    );
  }

  /** Messages that asked about the newest resolution of a complaint. */
  private async openResolutions(
    recipientId: string,
  ): Promise<ResolutionQuestion[]> {
    const sent = await this.prisma.notificationDelivery.findMany({
      where: {
        channel: 'WHATSAPP',
        status: 'SENT',
        notification: {
          recipientId,
          topic: { in: RESOLUTION_TOPICS },
          grievance: {
            status: 'RESOLVED',
            sensitive: false,
            identityHiding: false,
          },
        },
      },
      orderBy: { sentAt: 'desc' },
      take: 20,
      select: {
        providerMessageId: true,
        sentAt: true,
        notification: {
          select: {
            variables: true,
            grievance: {
              select: {
                id: true,
                reference: true,
                resolutions: { orderBy: { resolvedAt: 'desc' }, take: 1 },
              },
            },
          },
        },
      },
    });
    const questions: ResolutionQuestion[] = [];
    for (const { providerMessageId, sentAt, notification } of sent) {
      const { id, reference, resolutions } = notification.grievance!;
      const [latest] = resolutions;
      const { resolutionId } = notification.variables as {
        resolutionId?: string;
      };
      // A message about an earlier resolution no longer waits for an answer.
      if (!sentAt || latest?.response || latest?.id !== resolutionId) continue;
      questions.push({
        kind: 'resolution',
        messageKey: providerMessageId && this.reviews.keyOf(providerMessageId),
        sentAt,
        grievanceId: id,
        resolutionId: latest.id,
        reference: reference!,
      });
    }
    return questions;
  }

  /** The quoted message asked something once, but no longer waits for an answer. */
  private async isPast(
    messageKey: string,
    contact: Contact,
    { quotedId }: { quotedId: string | null },
  ): Promise<boolean> {
    if (await this.reviews.isPast(messageKey, contact)) return true;
    const { actor } = contact.viewer;
    if (!actor) return false;
    const asked = await this.prisma.notificationDelivery.count({
      where: {
        provider: 'whatsapp',
        providerMessageId: quotedId,
        notification: {
          recipientId: actor.userId,
          topic: { in: RESOLUTION_TOPICS },
        },
      },
    });
    return asked > 0;
  }

  private async assistantSpokeAt(conversationId: string): Promise<Date | null> {
    const latest = await this.prisma.message.findFirst({
      where: { conversationId, role: 'ASSISTANT' },
      orderBy: { createdAt: 'desc' },
      select: { createdAt: true },
    });
    return latest?.createdAt ?? null;
  }
}
