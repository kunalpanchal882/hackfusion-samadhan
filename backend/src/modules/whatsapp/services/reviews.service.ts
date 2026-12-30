import type { CaseDetail } from '@hackfusion/shared';
import {
  ConflictException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { CryptoService } from '../../../common/crypto.service.js';
import { REVIEW_TTL_MS } from '../../../constants/whatsapp.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { CaseQueriesService } from '../../cases/services/case-queries.service.js';
import { DraftsService } from '../../cases/services/drafts.service.js';
import { SubmissionService } from '../../cases/services/submission.service.js';
import { summarize } from '../domain/summary.js';
import type { Waiting } from '../domain/waiting.js';
import { CommandsService } from './commands.service.js';
import type { Contact } from './contacts.service.js';
import { RepliesService } from './replies.service.js';
import { VerificationService } from './verification.service.js';

type Review = Extract<Waiting, { kind: 'review' }>;

/** Sends the summary of a draft and acts on the number that answers it. */
@Injectable()
export class ReviewsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: CryptoService,
    private readonly queries: CaseQueriesService,
    private readonly drafts: DraftsService,
    private readonly submission: SubmissionService,
    private readonly commands: CommandsService,
    private readonly replies: RepliesService,
    private readonly verification: VerificationService,
  ) {}

  /** Stored instead of the provider's message ID, and compared with the quoted one. */
  keyOf = (providerMessageId: string) =>
    this.crypto.hashToken(`whatsapp:${providerMessageId}`);

  async send(contact: Contact, draftId: string): Promise<void> {
    const { actor } = contact.viewer;
    const draft = await this.queries.get(contact.viewer, draftId);
    if (draft.status !== 'DRAFT' || !draft.readyToSubmit) return;
    if (!actor && !draft.veryUrgent) {
      return this.verification.beforeSending(contact, draftId);
    }
    if (draft.identityProtected && !draft.veryUrgent) {
      const link = this.replies.link(`/complaints/${draftId}`);
      await this.replies.send(
        contact,
        this.replies.text(contact, 'privateReview', { link }),
      );
      return;
    }
    await this.close(draftId);
    const { providerMessageId } = await this.replies.send(
      contact,
      // Someone else may read this phone, so danger is confirmed without the details.
      draft.identityProtected
        ? this.replies.text(contact, 'urgentReview', { place: placeOf(draft) })
        : this.replies.text(contact, 'review', { summary: summarize(draft) }),
    );
    await this.prisma.confirmationRequest.create({
      data: {
        grievanceId: draftId,
        recipientId: actor?.userId,
        channel: 'WHATSAPP',
        purpose: 'SUBMIT_GRIEVANCE',
        tokenHash: this.keyOf(providerMessageId),
        draftVersion: draft.draftVersion,
        expiresAt: new Date(Date.now() + REVIEW_TTL_MS),
      },
    });
  }

  async waiting(contact: Contact): Promise<Review[]> {
    const pending = await this.prisma.confirmationRequest.findMany({
      where: {
        ...askedOf(contact),
        channel: 'WHATSAPP',
        purpose: 'SUBMIT_GRIEVANCE',
        status: 'PENDING',
        expiresAt: { gt: new Date() },
        AND: { grievance: { status: 'DRAFT' } },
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
  async isPast(messageKey: string, contact: Contact): Promise<boolean> {
    const found = await this.prisma.confirmationRequest.count({
      where: { tokenHash: messageKey, ...askedOf(contact) },
    });
    return found > 0;
  }

  async act(
    contact: Contact,
    review: Review,
    choice: 1 | 2 | 3,
    messageId: string,
  ): Promise<void> {
    if (choice === 1) return this.submit(contact, review, messageId);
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
  private async submit(contact: Contact, review: Review, messageId: string) {
    const { actor } = contact.viewer;
    let item: CaseDetail;
    try {
      item = actor
        ? await this.submission.submit(
            actor,
            review.grievanceId,
            review.draftVersion,
            'WHATSAPP',
          )
        : await this.submission.submitUrgent(
            contact.viewer,
            review.grievanceId,
            review.draftVersion,
            'WHATSAPP',
            contact.phone,
          );
    } catch (error) {
      // This number sent several already, so it has to be checked now.
      if (!actor && error instanceof ForbiddenException) {
        return this.verification.beforeSending(contact, review.grievanceId);
      }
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
    if (!actor) return this.askAfterSending(contact, item, messageId);
    const updates = await this.commands.hasUpdates(actor.userId);
    const text = this.replies.text(contact, 'submitted', {
      ref: item.reference!,
    });
    await this.replies.answer(
      contact,
      messageId,
      updates
        ? text
        : `${text}\n\n${this.replies.text(contact, 'offerUpdates')}`,
    );
  }

  private async askAfterSending(
    contact: Contact,
    { reference }: CaseDetail,
    messageId: string,
  ) {
    const text = this.replies.text(contact, 'urgentSubmitted', {
      ref: reference!,
    });
    await this.replies.answer(contact, messageId, text);
    await this.verification.afterSending(contact);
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

/** A guest answers only for their own chat. A citizen answers for their account. */
const askedOf = ({
  viewer,
  conversationId,
}: Contact): Prisma.ConfirmationRequestWhereInput =>
  viewer.actor
    ? { recipientId: viewer.actor.userId }
    : { recipientId: null, grievance: { identity: { conversationId } } };

const placeOf = ({ locality, taluka }: CaseDetail) =>
  [locality, taluka].filter(Boolean).join(', ');
