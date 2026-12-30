import { ConflictException, Injectable } from '@nestjs/common';
import { CryptoService } from '../../../common/crypto.service.js';
import { WhatsAppSender } from '../../../integrations/whatsapp/whatsapp.sender.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Actor } from '../../auth/decorators/actor.js';
import { CaseQueriesService } from '../../cases/services/case-queries.service.js';
import { ConversationsService } from '../../cases/services/conversations.service.js';
import { DraftsService } from '../../cases/services/drafts.service.js';
import { SubmissionService } from '../../cases/services/submission.service.js';
import type { CallerInput } from '../domain/caller-input.js';
import { speakSummary, spell } from '../domain/speech.js';
import type { Caller, Confirmed, DraftVersion } from './caller.js';
import { WhatsAppOfferService } from './whatsapp-offer.service.js';

/** Reads a draft aloud and acts on the key or word that answers it. */
@Injectable()
export class SpokenReviewService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: CryptoService,
    private readonly queries: CaseQueriesService,
    private readonly conversations: ConversationsService,
    private readonly drafts: DraftsService,
    private readonly submission: SubmissionService,
    private readonly offers: WhatsAppOfferService,
    private readonly whatsapp: WhatsAppSender,
  ) {}

  async read(caller: Caller, draftId: string): Promise<void> {
    const draft = await this.queries.get(caller.call.viewer, draftId);
    if (draft.status !== 'DRAFT' || !draft.readyToSubmit) return;
    const { draftVersion } = draft;
    caller.step = { name: 'review', draftId, draftVersion };
    caller.say('review', { summary: speakSummary(draft) });
    caller.say('reviewKeys');
    // A protected complaint stays off WhatsApp.
    if (this.canMove(caller) && !draft.identityProtected) {
      caller.say('reviewWhatsApp');
    }
  }

  edit(caller: Caller) {
    caller.step = { name: 'talk' };
    caller.say('edit');
  }

  async cancel(caller: Caller, { draftId }: DraftVersion): Promise<void> {
    await this.drafts.cancel(caller.call.viewer, draftId);
    caller.step = { name: 'talk' };
    caller.say('cancelled');
  }

  async moveToWhatsApp(caller: Caller, { draftId }: DraftVersion) {
    const draft = await this.queries.get(caller.call.viewer, draftId);
    if (!this.canMove(caller) || draft.identityProtected) {
      caller.say('keysUnclear');
      return;
    }
    await this.offers.move(caller);
  }

  /** Keeps what the caller said or pressed as proof, before their phone is checked. */
  async confirm(
    { call, turnId }: Caller,
    { draftId, draftVersion }: DraftVersion,
    input: CallerInput,
  ): Promise<Confirmed> {
    const byKey = input.kind === 'keys';
    const { id } = await this.conversations.addMessage(
      call.viewer,
      call.conversationId,
      {
        content: byKey ? input.keys : input.text,
        clientMessageId: turnId,
      },
      {
        channel: 'PHONE_CALL',
        type: byKey ? 'KEYPAD' : 'TRANSCRIPT',
        callSessionId: call.id,
      },
    );
    return { draftId, draftVersion, messageId: id };
  }

  /** The caller confirmed this version, and their phone is checked. */
  async submit(
    caller: Caller,
    actor: Actor,
    confirmed: Confirmed,
  ): Promise<void> {
    const { draftId, draftVersion } = confirmed;
    caller.step = { name: 'talk' };
    let reference: string;
    try {
      const item = await this.submission.submit(
        actor,
        draftId,
        draftVersion,
        'PHONE_CALL',
      );
      reference = item.reference!;
    } catch (error) {
      if (!(error instanceof ConflictException)) throw error;
      caller.say('changed');
      await this.read(caller, draftId);
      return;
    }
    await this.record(caller, actor, confirmed);
    caller.say('submitted', { ref: spell(reference) });
    await this.offers.offerUpdates(caller, actor);
  }

  private canMove = ({ call }: Caller) =>
    this.whatsapp.available && call.phone !== null;

  /** Keeps the proof of what was confirmed, by whom and how. */
  private async record(
    caller: Caller,
    actor: Actor,
    { draftId, draftVersion, messageId }: Confirmed,
  ) {
    const now = new Date();
    await this.prisma.confirmationRequest.createMany({
      skipDuplicates: true,
      data: {
        grievanceId: draftId,
        recipientId: actor.userId,
        channel: 'PHONE_CALL',
        purpose: 'SUBMIT_GRIEVANCE',
        status: 'CONFIRMED',
        tokenHash: this.crypto.hashToken(
          `phone:${caller.call.id}:${draftId}:${draftVersion}`,
        ),
        draftVersion,
        responseMessageId: messageId,
        expiresAt: now,
        respondedAt: now,
      },
    });
  }
}
