import {
  HttpException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { CryptoService } from '../../../common/crypto.service.js';
import { indianMobile } from '../../../common/mobile.js';
import type { WhatsAppText } from '../../../constants/whatsapp-messages.js';
import {
  MAX_CODES_PER_CHAT,
  VERIFICATION_TTL_MS,
} from '../../../constants/whatsapp.js';
import type { InboundWhatsApp } from '../../../integrations/whatsapp/whatsapp.sender.js';
import { OtpService } from '../../auth/services/otp.service.js';
import { SubmissionService } from '../../cases/services/submission.service.js';
import { readCommand } from '../domain/commands.js';
import { soundsDangerous } from '../domain/danger.js';
import {
  readCode,
  readName,
  type Verification,
  verificationSchema,
  wantsNewCode,
  wantsToSkip,
} from '../domain/verification.js';
import { CommandsService } from './commands.service.js';
import { type Contact, ContactsService } from './contacts.service.js';
import { DangerCheckService } from './danger-check.service.js';
import { RepliesService } from './replies.service.js';

interface Checked {
  contact: Contact;
  /** Null when there is nothing left to answer. */
  message: InboundWhatsApp | null;
  /** Finished before the check, so its summary comes next. */
  draftId?: string;
}

/**
 * Asks someone new for their name and a code sent by SMS, before anything they send is accepted.
 * Only danger to people comes first: the assistant answers that at once.
 * The code is compared here and forgotten. It is never saved and never reaches the assistant.
 */
@Injectable()
export class VerificationService {
  constructor(
    private readonly contacts: ContactsService,
    private readonly otp: OtpService,
    private readonly crypto: CryptoService,
    private readonly commands: CommandsService,
    private readonly replies: RepliesService,
    private readonly submission: SubmissionService,
    private readonly danger: DangerCheckService,
  ) {}

  /** A draft that is not very urgent is ready. Its summary follows once the number is checked. */
  async beforeSending(contact: Contact, draftId: string): Promise<void> {
    await this.restart(contact, { draftId });
    await this.say(contact, 'askNameToSend');
  }

  /** A very urgent complaint is registered. Everything from here on is their choice. */
  async afterSending(contact: Contact): Promise<void> {
    await this.restart(contact, { registered: true });
    await this.say(contact, 'urgentAskName');
  }

  /** Null while we wait. Otherwise what must be answered now, and as whom. */
  async take(
    contact: Contact,
    message: InboundWhatsApp,
  ): Promise<Checked | null> {
    const text = message.file ? null : message.text;
    const command = text ? readCommand(text) : null;
    if (command?.name === 'stop' || command?.name === 'language') {
      await this.commands.run(contact, command);
      return null;
    }
    const state = await this.load(contact);
    const urgent = state?.step === 'urgent';
    const asksForAccount =
      command?.name === 'status' || command?.name === 'start';
    if (urgent && !asksForAccount) return { contact, message };
    if (text && !command && (await this.isDanger(state, text))) {
      await this.restart(contact, { step: 'urgent' });
      return { contact, message };
    }
    if (!state || urgent) {
      const held = text && !command ? { id: message.id, text } : null;
      await this.begin(contact, held);
    } else if (!text) {
      await this.say(contact, 'verifyFirst');
    } else if (state.step === 'name') {
      await this.takeName(contact, message, state, text);
    } else if (state.step === 'number') {
      await this.takeNumber(contact, state, text);
    } else {
      return this.takeCode(contact, message, state, text);
    }
    return null;
  }

  /** An expected answer is never read as danger, and never leaves this service. */
  private async isDanger(
    state: Verification | null,
    text: string,
  ): Promise<boolean> {
    if (state?.step === 'number' && indianMobile(text)) return false;
    if (state?.step === 'code' && (readCode(text) || wantsNewCode(text))) {
      return false;
    }
    if (state?.step === 'name' && (readName(text) || wantsToSkip(text))) {
      return soundsDangerous(text);
    }
    return this.danger.check(text);
  }

  /** The number of codes sent stays, so starting again never allows more. */
  private async restart(contact: Contact, state: Partial<Verification>) {
    const earlier = await this.load(contact);
    await this.save(contact, {
      step: 'name',
      startedAt: Date.now(),
      codesSent: earlier?.codesSent ?? 0,
      ...state,
    });
  }

  private async begin(contact: Contact, held: Verification['held'] | null) {
    await this.save(contact, {
      step: 'name',
      startedAt: Date.now(),
      codesSent: 0,
      ...(held && {
        held: { id: held.id, text: this.crypto.encrypt(held.text) },
      }),
    });
    await this.say(contact, 'askName');
  }

  private async takeName(
    contact: Contact,
    message: InboundWhatsApp,
    state: Verification,
    text: string,
  ) {
    const skipped = state.registered === true && wantsToSkip(text);
    const name = readCommand(text) || skipped ? null : readName(text);
    if (!name && !skipped) return this.say(contact, 'nameUnclear');
    if (name && state.registered) {
      await this.submission.addContact(contact.conversationId, { name });
    }
    const named = {
      ...state,
      ...(name && { name: this.crypto.encrypt(name) }),
    };
    if (message.phone) return this.sendCode(contact, named, message.phone);
    await this.save(contact, { ...named, step: 'number' });
    await this.say(contact, 'askNumber');
  }

  private async takeNumber(
    contact: Contact,
    state: Verification,
    text: string,
  ) {
    const phone = indianMobile(text);
    if (!phone) return this.say(contact, 'numberUnclear');
    if (state.registered) {
      // Staff can call back even if the code is never typed.
      await this.submission.addContact(contact.conversationId, { phone });
    }
    await this.sendCode(contact, state, phone);
  }

  private async sendCode(contact: Contact, state: Verification, phone: string) {
    const next: Verification = {
      ...state,
      step: 'code',
      phone: this.crypto.encrypt(phone),
      challengeId: undefined,
    };
    // Someone who hides their number could otherwise send codes to many strangers.
    if (state.codesSent >= MAX_CODES_PER_CHAT) {
      return this.say(contact, 'codeNotSent');
    }
    try {
      const { challengeId } = await this.otp.request(
        { phone, language: contact.language },
        'WHATSAPP_VERIFICATION',
      );
      await this.save(contact, {
        ...next,
        challengeId,
        codesSent: state.codesSent + 1,
      });
      await this.say(contact, 'codeSent', { end: phone.slice(-4) });
    } catch (error) {
      if (!(error instanceof HttpException)) throw error;
      // An earlier code may still work, so it is kept.
      await this.save(contact, { ...next, challengeId: state.challengeId });
      await this.say(contact, 'codeNotSent');
    }
  }

  private async takeCode(
    contact: Contact,
    message: InboundWhatsApp,
    state: Verification,
    text: string,
  ): Promise<Checked | null> {
    const phone = this.crypto.decrypt(state.phone ?? '');
    if (wantsNewCode(text)) {
      await this.sendCode(contact, state, phone);
      return null;
    }
    const code = readCode(text);
    if (!code || !state.challengeId) {
      await this.say(contact, 'codeWrong');
      return null;
    }
    const name = state.name ? this.crypto.decrypt(state.name) : null;
    try {
      const user = await this.otp.verifyConversation(
        {
          challengeId: state.challengeId,
          phone,
          code,
          language: contact.language,
        },
        'WHATSAPP_VERIFICATION',
        contact.conversationId,
      );
      await this.contacts.verified(contact.chatId, user, name);
    } catch (error) {
      if (!(error instanceof UnauthorizedException)) throw error;
      await this.say(contact, 'codeWrong');
      return null;
    }
    const known = await this.contacts.find(message);
    if (!known) return null;
    if (name) await this.say(known, 'verified', { name });
    else await this.say(known, 'verifiedNoName');
    if (state.draftId) {
      return { contact: known, message: null, draftId: state.draftId };
    }
    if (!state.held) return null;
    const { id, text: held } = state.held;
    return {
      contact: known,
      message: {
        ...message,
        id,
        text: this.crypto.decrypt(held),
        quotedId: null,
      },
    };
  }

  /** Starts again after a day, so an old question is never answered by accident. */
  private async load({ chatId }: Contact): Promise<Verification | null> {
    const { data } = verificationSchema.safeParse(
      await this.contacts.verification(chatId),
    );
    const fresh = data && data.startedAt > Date.now() - VERIFICATION_TTL_MS;
    return fresh ? data : null;
  }

  private save({ chatId }: Contact, state: Verification) {
    // Leaves out what is not set, because JSON has no `undefined`.
    return this.contacts.setVerification(
      chatId,
      JSON.parse(JSON.stringify(state)) as Verification,
    );
  }

  private async say(
    contact: Contact,
    name: keyof WhatsAppText,
    values: Record<string, string> = {},
  ) {
    const link = this.replies.link('/sign-in');
    await this.replies.send(
      contact,
      this.replies.text(contact, name, { link, ...values }),
    );
  }
}
