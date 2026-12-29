import type { CaseDetail } from '@hackfusion/shared';
import { ConflictException, Injectable } from '@nestjs/common';
import { CryptoService } from '../../../common/crypto.service.js';
import { REVIEW_TTL_MS } from '../../../constants/whatsapp.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Actor } from '../../auth/decorators/actor.js';
import { CaseQueriesService } from '../../cases/services/case-queries.service.js';
import { ConversationsService } from '../../cases/services/conversations.service.js';
import { DraftsService } from '../../cases/services/drafts.service.js';
import { SubmissionService } from '../../cases/services/submission.service.js';
import { summarize } from '../domain/summary.js';
import type { Waiting } from '../domain/waiting.js';
import { CommandsService } from './commands.service.js';
import type { Contact } from './contacts.service.js';
import { RepliesService } from './replies.service.js';

type Review = Extract<Waiting, { kind: 'review' }>;

/** Sends the summary of a draft and acts on the number that answers it. */
@Injectable()
export class ReviewsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: CryptoService,
    private readonly conversations: ConversationsService,
    private readonly queries: CaseQueriesService,
    private readonly drafts: DraftsService,
    private readonly submission: SubmissionService,
    private readonly commands: CommandsService,
    private readonly replies: RepliesService,
  ) {}

  /** Stored instead of the provider's message ID, and compared with the quoted one. */
  keyOf = (providerMessageId: string) =>
    this.crypto.hashToken(`whatsapp:${providerMessageId}`);

  async send(contact: Contact, draftId: string): Promise<void> {
    const { actor } = contact.viewer;
    if (!actor) return this.sendVerifyLink(contact);
    const draft = await this.queries.get(contact.viewer, draftId);
    if (draft.status !== 'DRAFT' || !draft.readyToSubmit) return;
    if (draft.identityProtected) {
      const link = this.replies.link('/report');
      await this.replies.send(
        contact,
        this.replies.text(contact, 'privateReview', { link }),
      );
      return;
    }
    await this.close(draftId);
    const { providerMessageId } = await this.replies.send(
      contact,
      this.replies.text(contact, 'review', { summary: summarize(draft) }),
    );
    await this.prisma.confirmationRequest.create({
      data: {
        grievanceId: draftId,
        recipientId: actor.userId,
        channel: 'WHATSAPP',
        purpose: 'SUBMIT_GRIEVANCE',
        tokenHash: this.keyOf(providerMessageId),
        draftVersion: draft.draftVersion,
        expiresAt: new Date(Date.now() + REVIEW_TTL_MS),
      },
    });
  }

  async waiting(recipientId: string): Promise<Review[]> {
    const pending = await this.prisma.confirmationRequest.findMany({
      where: {
        recipientId,
        channel: 'WHATSAPP',
        purpose: 'SUBMIT_GRIEVANCE',
        status: 'PENDING',
        expiresAt: { gt: new Date() },
        grievance: { status: 'DRAFT' },
      },
    });
    return pending.map((item) => ({
      kind: 'review',
      messageKey: item.tokenHash,
      sentAt: item.createdAt,
      requestId: item.id,
      grievanceId: item.grievanceId,
      draftVersion: item.draftVersion!,
    }));
  }

  /** True for a summary that was answered, replaced or has expired. */
  async isPast(messageKey: string, recipientId: string): Promise<boolean> {
    const found = await this.prisma.confirmationRequest.count({
      where: { tokenHash: messageKey, recipientId },
    });
    return found > 0;
  }

  async act(
    contact: Contact,
    actor: Actor,
    review: Review,
    choice: 1 | 2 | 3,
    messageId: string,
  ): Promise<void> {
    if (choice === 1) return this.submit(contact, actor, review, messageId);
    if (choice === 3) {
      await this.drafts.cancel(contact.viewer, review.grievanceId);
    }
    await this.settle(review, 'DECLINED', messageId);
    await this.replies.answer(
      contact,
      messageId,
      this.replies.text(contact, choice === 2 ? 'edit' : 'cancelled'),
    );
  }

  /** Submitting first is safe: if we stop halfway, the same answer returns the same complaint. */
  private async submit(
    contact: Contact,
    actor: Actor,
    review: Review,
    messageId: string,
  ) {
    let item: CaseDetail;
    try {
      item = await this.submission.submit(
        actor,
        review.grievanceId,
        review.draftVersion,
      );
    } catch (error) {
      if (!(error instanceof ConflictException)) throw error;
      await this.replies.answer(
        contact,
        messageId,
        this.replies.text(contact, 'changed'),
      );
      await this.send(contact, review.grievanceId);
      return;
    }
    await this.settle(review, 'CONFIRMED', messageId);
    const updates = await this.commands.hasUpdates(actor.userId);
    const text = this.replies.text(contact, 'submitted', {
      ref: item.reference!,
    });
    await this.replies.answer(
      contact,
      messageId,
      updates ? text : `${text} ${this.replies.text(contact, 'offerUpdates')}`,
    );
  }

  private async sendVerifyLink(contact: Contact) {
    const token = await this.conversations.handOver(contact.conversationId);
    if (!token) return;
    const link = this.replies.link('/api/v1/whatsapp/continue', { token });
    await this.replies.send(
      contact,
      this.replies.text(contact, 'verify', { link }),
    );
  }

  /** Only the newest summary of a draft can be answered. */
  private async close(grievanceId: string) {
    await this.prisma.confirmationRequest.updateMany({
      where: { grievanceId, status: 'PENDING' },
      data: { status: 'CANCELLED' },
    });
  }

  private async settle(
    { requestId }: Review,
    status: 'CONFIRMED' | 'DECLINED',
    responseMessageId: string,
  ) {
    await this.prisma.confirmationRequest.updateMany({
      where: { id: requestId, status: 'PENDING' },
      data: { status, responseMessageId, respondedAt: new Date() },
    });
  }
}
