import { HttpException, Injectable } from '@nestjs/common';
import { WhatsAppSender } from '../../../integrations/whatsapp/whatsapp.sender.js';
import type { Actor } from '../../auth/decorators/actor.js';
import { PreferencesService } from '../../notifications/services/preferences.service.js';
import { HandoffService } from '../../whatsapp/services/handoff.service.js';
import { CallRecordsService } from './call-records.service.js';
import type { Caller } from './caller.js';

/** Asks before anything is sent to WhatsApp. */
@Injectable()
export class WhatsAppOfferService {
  constructor(
    private readonly whatsapp: WhatsAppSender,
    private readonly handoff: HandoffService,
    private readonly preferences: PreferencesService,
    private readonly records: CallRecordsService,
  ) {}

  offerToContinue(caller: Caller) {
    if (!this.whatsapp.available || !caller.call.phone) {
      caller.say('whatsappFailed');
      return;
    }
    this.ask(caller, 'continue');
  }

  ask(caller: Caller, wants: 'updates' | 'continue') {
    caller.step = { name: 'whatsapp', wants };
    caller.say(wants === 'updates' ? 'offerUpdates' : 'offerContinue');
  }

  async offerUpdates(caller: Caller, { userId }: Actor): Promise<void> {
    const channel = (await this.preferences.list(userId)).find(
      (choice) => choice.channel === 'WHATSAPP',
    );
    if (!channel?.available || channel.enabled) return;
    this.ask(caller, 'updates');
  }

  async accept(caller: Caller, wants: 'updates' | 'continue'): Promise<void> {
    if (wants === 'continue') return this.move(caller);
    const { actor } = caller.call.viewer;
    caller.step = { name: 'talk' };
    if (!actor) return;
    try {
      await this.preferences.set(actor.userId, {
        channel: 'WHATSAPP',
        enabled: true,
      });
      await this.records.allowWhatsApp(caller.call);
      caller.say('updatesOn');
    } catch (error) {
      if (!(error instanceof HttpException)) throw error;
      caller.say('whatsappFailed');
    }
  }

  /** The same draft continues when the owner of the number answers the message. */
  async move(caller: Caller): Promise<void> {
    const { call } = caller;
    caller.step = { name: 'talk' };
    try {
      await this.handoff.move(call.conversationId, call.phone!);
      await this.records.allowWhatsApp(call);
      caller.say('moved');
    } catch (error) {
      if (!(error instanceof HttpException)) throw error;
      caller.say('whatsappFailed');
    }
  }
}
