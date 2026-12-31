import type { CaseDetail } from '@hackfusion/shared';
import {
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { CryptoService } from '../../../common/crypto.service.js';
import { WhatsAppSender } from '../../../integrations/whatsapp/whatsapp.sender.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Actor } from '../../auth/decorators/actor.js';
import { CaseQueriesService } from '../../cases/services/case-queries.service.js';
import { ConversationsService } from '../../cases/services/conversations.service.js';
import { DraftsService } from '../../cases/services/drafts.service.js';
import { SubmissionService } from '../../cases/services/submission.service.js';
import type { CallerInput } from '../domain/caller-input.js';
import { wasReadOut } from '../domain/live-transcript.js';
import { speakSummary, spell } from '../domain/speech.js';
import type { Caller, Confirmed, DraftVersion, Step } from './caller.js';
import { WhatsAppOfferService } from './whatsapp-offer.service.js';

/** Reads a draft aloud and acts on the key or word that answers it. */
@Injectable()
export class SpokenReviewService {
  private readonly logger = new Logger(SpokenReviewService.name);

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
    const heardFrom = caller.voice?.length ?? 0;
    caller.step = { name: 'review', draftId, draftVersion, heardFrom };
    if (draft.veryUrgent) {
      return caller.say('urgentReview', {
        summary: speakSummary(draft, caller.language),
      });
    }
    caller.say('review', { summary: speakSummary(draft, caller.language) });
    caller.say('reviewKeys');
    // A protected complaint stays off WhatsApp.
    if (this.canMove(caller) && !draft.identityProtected) {
      caller.say('reviewWhatsApp');
    }
  }

  /**
   * A live voice hears every "yes" while it talks and can leave words out. So only a key sends the
   * complaint, and only after it was really read aloud. Says what is missing when it is not.
   */
  async mayConfirmLive(
    caller: Caller,
    step: Extract<Step, { name: 'review' }>,
    input: CallerInput,
  ): Promise<boolean> {
    if (input.kind !== 'keys') {
      caller.say('reviewKeys');
      return false;
    }
    const draft = await this.queries.get(caller.call.viewer, step.draftId);
    const spoken = caller.voice!.slice(step.heardFrom);
    if (wasReadOut(draft.description ?? '', spoken)) return true;
    this.logger.warn('The live voice did not read the complaint out in full');
    await this.read(caller, step.draftId);
    return false;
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
    const item = await this.unlessChanged(caller, draftId, () =>
      this.submission.submit(actor, draftId, draftVersion, 'PHONE_CALL'),
    );
    if (!item) return;
    await this.record(caller, actor, confirmed);
    caller.say('submitted', { ref: spell(item.reference!) });
    await this.offers.offerUpdates(caller, actor);
  }

  /** Danger to people is sent before the phone is checked. Anything else needs the code first. */
  async submitUrgent(
    caller: Caller,
    confirmed: Confirmed,
  ): Promise<'registered' | 'changed' | 'code-first'> {
    const { draftId, draftVersion } = confirmed;
    const { viewer, phone } = caller.call;
    const { veryUrgent } = await this.queries.get(viewer, draftId);
    if (!veryUrgent) return 'code-first';
    let item: CaseDetail | null;
    try {
      item = await this.unlessChanged(caller, draftId, () =>
        this.submission.submitUrgent(
          viewer,
          draftId,
          draftVersion,
          'PHONE_CALL',
          phone,
        ),
      );
    } catch (error) {
      // This number sent several already, so it has to be checked now.
      if (error instanceof ForbiddenException) return 'code-first';
      throw error;
    }
    if (!item) return 'changed';
    await this.record(caller, null, confirmed);
    caller.say('urgentSubmitted', { ref: spell(item.reference!) });
    return 'registered';
  }

  /** Null when the draft is no longer the one they heard. They then hear it again. */
  private async unlessChanged(
    caller: Caller,
    draftId: string,
    send: () => Promise<CaseDetail>,
  ): Promise<CaseDetail | null> {
    caller.step = { name: 'talk' };
    try {
      return await send();
    } catch (error) {
      if (!(error instanceof ConflictException)) throw error;
      caller.say('changed');
      await this.read(caller, draftId);
      return null;
    }
  }

  private canMove = ({ call }: Caller) =>
    this.whatsapp.available && call.phone !== null;

  /** Keeps the proof of what was confirmed, by whom and how. */
  private async record(
    caller: Caller,
    actor: Actor | null,
    { draftId, draftVersion, messageId }: Confirmed,
  ) {
    const now = new Date();
    await this.prisma.confirmationRequest.createMany({
      skipDuplicates: true,
      data: {
        grievanceId: draftId,
        recipientId: actor?.userId,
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
