import { ConflictException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { AgentRunsService } from '../../agent/services/agent-runs.service.js';
import { IntakeAgentService } from '../../agent/services/intake-agent.service.js';
import { announceConversation } from '../../case-core/case-events.js';
import { ConversationsService } from '../../cases/services/conversations.service.js';
import type { Contact } from './contacts.service.js';
import { RepliesService } from './replies.service.js';
import { ReviewsService } from './reviews.service.js';

/** Lets the same assistant as the website answer, and adds the summary to confirm. */
@Injectable()
export class AssistantService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly conversations: ConversationsService,
    private readonly runs: AgentRunsService,
    private readonly agent: IntakeAgentService,
    private readonly reviews: ReviewsService,
    private readonly replies: RepliesService,
  ) {}

  async reply(contact: Contact, messageId: string, text: string) {
    const { viewer, conversationId, language } = contact;
    const question = await this.conversations.addMessage(
      viewer,
      conversationId,
      { content: text.slice(0, 5000), clientMessageId: messageId },
      { channel: 'WHATSAPP' },
    );
    let runId: string;
    try {
      runId = await this.runs.start(conversationId, 'WHATSAPP');
    } catch (error) {
      if (!(error instanceof ConflictException)) throw error;
      // The website is being answered at this moment. The message is saved for the next turn.
      await this.replies.send(contact, this.replies.text(contact, 'problem'));
      return;
    }
    let draftToReview: string | null = null;
    const answer = await this.agent.run(runId, {
      viewer,
      conversationId,
      language,
      style: 'whatsapp',
      emit: (event) => {
        if (event.type === 'data' && event.name === 'review') {
          draftToReview = event.data.grievanceId;
        }
      },
    });
    await this.replies.answer(contact, question.id, answer);
    if (draftToReview) await this.reviews.send(contact, draftToReview);
    if (viewer.actor) {
      // An open page of the same person shows the new messages.
      await announceConversation(
        this.prisma,
        viewer.actor.userId,
        conversationId,
      );
    }
  }
}
