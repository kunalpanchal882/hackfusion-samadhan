import { createHash } from 'node:crypto';
import type { Language } from '@hackfusion/shared';
import { Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { CryptoService } from '../../../common/crypto.service.js';
import { ENV } from '../../../config/config.module.js';
import type { Env } from '../../../config/env.js';
import { GREETING } from '../../../constants/phone-messages.js';
import { MAX_ANSWER_KEYS, MAX_CALL_SECONDS } from '../../../constants/phone.js';
import { SpeechProvider } from '../../../integrations/speech/speech.provider.js';
import { vapiAssistant } from '../../../integrations/vapi/vapi-assistant.js';
import {
  callerNumber,
  type VapiEvent,
  type VapiLiveRequest,
  type VapiTurn,
} from '../../../integrations/vapi/vapi-payloads.js';
import {
  type CallerInput,
  readAnswer,
  readTurn,
  type Turn,
} from '../domain/caller-input.js';
import {
  askedLanguage,
  heardLanguage,
  languageOfKeys,
} from '../domain/call-language.js';
import { saysDigits } from '../domain/key-entry.js';
import { CallRecordsService } from './call-records.service.js';
import { Caller, type Step } from './caller.js';
import { Line } from './line.js';
import { PhoneCheckService } from './phone-check.service.js';
import { SpokenAssistantService } from './spoken-assistant.service.js';
import { SpokenReviewService } from './spoken-review.service.js';
import { WhatsAppOfferService } from './whatsapp-offer.service.js';

/** Runs phone calls: starts them, answers each turn and notes how they ended. */
@Injectable()
export class CallsService {
  private readonly logger = new Logger(CallsService.name);
  /** Kept in this process, so one call must always reach the same server. */
  private readonly lines = new Map<string, Line>();

  constructor(
    private readonly records: CallRecordsService,
    private readonly assistant: SpokenAssistantService,
    private readonly review: SpokenReviewService,
    private readonly check: PhoneCheckService,
    private readonly offers: WhatsAppOfferService,
    private readonly crypto: CryptoService,
    private readonly speech: SpeechProvider,
    @Inject(ENV) private readonly env: Env,
  ) {}

  /** The answer Vapi expects, or null when it only informs us. */
  async event(event: VapiEvent): Promise<object | null> {
    const { id } = event.call;
    if (event.type === 'assistant-request') {
      const dialed = event.phoneNumber ?? event.call.phoneNumber;
      this.dropOld();
      await this.records.open(id, dialed?.number ?? 'unknown');
      return {
        assistant: vapiAssistant({
          webhookUrl: new URL('/api/v1/webhooks/vapi', this.env.API_URL).href,
          callToken: this.crypto.keyedHash('call', id),
          greeting: GREETING,
          voice: this.voiceSource(),
          backupVoice: this.env.PHONE_VOICE,
          liveModel: this.env.LIVE_MODEL,
        }),
      };
    }
    if (event.type === 'status-update' && event.status) {
      await this.records.update(id, event.status, event.endedReason);
      if (event.status === 'ended') this.lines.delete(id);
    }
    return null;
  }

  /** Sarvam needs a key. Without one the Azure voice speaks. */
  private voiceSource() {
    const source = this.env.PHONE_VOICE_SOURCE;
    return source === 'sarvam' && !this.speech.available ? 'azure' : source;
  }

  /** Answers what the caller said or typed. `speak` receives the text while it is written. */
  async turn(request: VapiTurn, speak: (text: string) => void): Promise<void> {
    const turn = readTurn(request.messages);
    if (!turn) return;
    await this.lineOf(request).take(turn, speak, (step, say) =>
      this.answer(request, turn, step, say),
    );
  }

  /** What a live voice should say next. It asks us, but the caller's words come from Vapi. */
  liveTurn(request: VapiLiveRequest): Promise<string> {
    if (request.artifact.length === 0) {
      this.logger.warn('Vapi sent a live request without the conversation');
    }
    const line = this.lineOf(request);
    const turn = line.transcript.next(request.artifact);
    if (!turn) return line.answer;
    let answer = '';
    line.answer = line
      .take(
        turn,
        (text) => (answer += text),
        (step, say) => this.answer(request, turn, step, say),
      )
      .then(() => answer.trim());
    return line.answer;
  }

  private lineOf({ call }: Pick<VapiTurn, 'call'>): Line {
    const line = this.lines.get(call.id) ?? new Line();
    this.lines.set(call.id, line);
    return line;
  }

  /** Never throws, because the next turn of this call must still be handled. */
  private async answer(
    request: Pick<VapiTurn, 'call' | 'customer'>,
    { number, input, voice }: Turn,
    step: Step,
    speak: (text: string) => void,
  ): Promise<Step> {
    const { id } = request.call;
    let caller: Caller | null = null;
    try {
      const call = await this.records.load(id, callerNumber(request));
      // A typed code must not leave a trace, not even as a hash.
      const secret = step.name === 'code' || step.name === 'number';
      const said = secret ? '' : JSON.stringify(input);
      const turnId = `${number}:${digest(said)}`;
      caller = new Caller(call, step, turnId, speak, voice ?? null);
      if (!(await this.chooseLanguage(caller, input))) {
        await this.route(caller, input);
      }
    } catch (error) {
      if (!caller && error instanceof NotFoundException) {
        this.lines.delete(id);
        return step;
      }
      const name = error instanceof Error ? error.name : 'UnknownError';
      this.logger.error(`Phone turn failed: ${name}`);
      caller?.say('problem');
    }
    return caller?.step ?? step;
  }

  /** Vapi does not always tell us that a call ended. */
  private dropOld() {
    const oldest = Date.now() - 2 * MAX_CALL_SECONDS * 1000;
    for (const [id, line] of this.lines) {
      if (line.openedAt < oldest) this.lines.delete(id);
    }
  }

  /**
   * True when the caller only pressed a key for their language. Those keys work until there is a
   * complaint, also for someone who spoke first. After that a digit answers a question.
   */
  private async chooseLanguage(
    caller: Caller,
    input: CallerInput,
  ): Promise<boolean> {
    const { call, step } = caller;
    if (input.kind === 'speech') {
      const language =
        askedLanguage(input.text) ??
        (call.language ? null : heardLanguage(input.text));
      if (language) await this.setLanguage(caller, language);
      return false;
    }
    const language = languageOfKeys(input.keys);
    if (!language || step.name !== 'talk') return false;
    if (call.language && (await this.records.hasComplaint(call))) return false;
    await this.setLanguage(caller, language);
    caller.say('start');
    return true;
  }

  private async setLanguage(caller: Caller, language: Language) {
    caller.call = await this.records.setLanguage(caller.call, language);
  }

  private async route(caller: Caller, input: CallerInput): Promise<void> {
    const { step } = caller;
    const answer = readAnswer(input);
    if ((step.name === 'code' || step.name === 'number') && step.registered) {
      const said = input.kind === 'speech' ? input.text : null;
      // The complaint is in, so someone in danger can go on talking. A spoken code is not kept.
      if (said && !saysDigits(said)) return this.goOn(caller, said, step);
    }
    if (step.name === 'code') return this.verify(caller, input);
    if (step.name === 'number') return this.check.takeNumber(caller, input);
    if (step.name === 'review' && answer) {
      if (answer === '1') return this.confirm(caller, step, input);
      if (answer === '2') return this.review.edit(caller);
      if (answer === '3') return this.review.cancel(caller, step);
      if (answer === '4') return this.review.moveToWhatsApp(caller, step);
      return caller.say('reviewKeys');
    }
    if (step.name === 'whatsapp' && (answer === '1' || answer === '2')) {
      if (caller.voice !== null && answer === '1' && input.kind === 'speech') {
        return this.offers.ask(caller, step.wants);
      }
      if (answer === '1') return this.offers.accept(caller, step.wants);
      caller.step = { name: 'talk' };
      return caller.say('declined');
    }
    // Anything else is conversation, also a correction in the middle of a question.
    caller.step = { name: 'talk' };
    if (input.kind === 'speech') {
      return this.assistant.reply(caller, input.text);
    }
    if (input.keys.length > MAX_ANSWER_KEYS) return caller.say('keysUnclear');
    return this.assistant.reply(caller, input.keys, 'KEYPAD');
  }

  private async confirm(
    caller: Caller,
    step: Extract<Step, { name: 'review' }>,
    input: CallerInput,
  ): Promise<void> {
    const allowed =
      caller.voice === null ||
      (await this.review.mayConfirmLive(caller, step, input));
    if (allowed) await this.send(caller, step, input);
  }

  private async send(
    caller: Caller,
    step: Extract<Step, { name: 'review' }>,
    input: CallerInput,
  ) {
    const { actor } = caller.call.viewer;
    const confirmed = await this.review.confirm(caller, step, input);
    if (actor) return this.review.submit(caller, actor, confirmed);
    const result = await this.review.submitUrgent(caller, confirmed);
    if (result === 'changed') return;
    const registered = result === 'registered';
    return this.check.start(caller, registered ? null : confirmed, registered);
  }

  /** Answers them, and the code can still be typed afterwards. */
  private async goOn(caller: Caller, said: string, step: Step) {
    caller.step = { name: 'talk' };
    await this.assistant.reply(caller, said);
    if (caller.step.name === 'talk') caller.step = step;
  }

  private async verify(caller: Caller, input: CallerInput) {
    const { step } = caller;
    if (!(await this.check.check(caller, input))) return;
    const { actor } = caller.call.viewer;
    if (step.name !== 'code' || !actor) return;
    if (step.send) return this.review.submit(caller, actor, step.send);
    if (step.registered) return this.offers.offerUpdates(caller, actor);
    // They asked about an earlier complaint, so the assistant can now answer that.
    return this.assistant.reply(caller, 'My phone is checked now.');
  }
}

/** Tells a longer version of the same sentence apart from a repeated request. */
const digest = (text: string) =>
  createHash('sha256').update(text).digest('hex').slice(0, 16);
