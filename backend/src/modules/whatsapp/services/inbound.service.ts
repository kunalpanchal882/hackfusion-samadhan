import { Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import { isPrismaError } from '../../../common/errors.js';
import {
  CHAT_LIMIT,
  CHAT_LIMIT_WINDOW_MS,
} from '../../../constants/whatsapp.js';
import {
  type InboundWhatsApp,
  WhatsAppSender,
} from '../../../integrations/whatsapp/whatsapp.sender.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { ChatLimit } from '../domain/chat-limit.js';
import { readChoice, readCommand } from '../domain/commands.js';
import { AssistantService } from './assistant.service.js';
import { ChoicesService } from './choices.service.js';
import { CommandsService } from './commands.service.js';
import { type Contact, ContactsService } from './contacts.service.js';
import { FilesService } from './files.service.js';
import { RepliesService } from './replies.service.js';
import { ReviewsService } from './reviews.service.js';
import { VerificationService } from './verification.service.js';

/** Takes every WhatsApp message once, one at a time per person, and decides who answers it. */
@Injectable()
export class InboundService implements OnModuleInit {
  private readonly logger = new Logger(InboundService.name);
  private readonly limit = new ChatLimit(CHAT_LIMIT, CHAT_LIMIT_WINDOW_MS);
  /** The last piece of work of each chat that is being answered. */
  private readonly busy = new Map<string, Promise<void>>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly whatsapp: WhatsAppSender,
    private readonly contacts: ContactsService,
    private readonly commands: CommandsService,
    private readonly choices: ChoicesService,
    private readonly files: FilesService,
    private readonly assistant: AssistantService,
    private readonly replies: RepliesService,
    private readonly verification: VerificationService,
    private readonly reviews: ReviewsService,
  ) {}

  onModuleInit() {
    this.whatsapp.onMessage((message) => this.receive(message));
  }

  /** People send three short messages in a row. Each waits until the one before is answered. */
  receive(message: InboundWhatsApp): Promise<void> {
    const { chatId } = message;
    const work = (this.busy.get(chatId) ?? Promise.resolve()).then(() =>
      this.handle(message),
    );
    this.busy.set(chatId, work);
    return work.finally(() => {
      if (this.busy.get(chatId) === work) this.busy.delete(chatId);
    });
  }

  /** Never throws, because the next message of this chat must still be handled. */
  private async handle(message: InboundWhatsApp): Promise<void> {
    let eventId: string | null = null;
    let contact: Contact | null = null;
    try {
      eventId = await this.claim(message);
      if (!eventId) return;
      const allowed = this.limit.check(message.chatId, Date.now());
      contact = allowed === 'ignore' ? null : await this.contacts.find(message);
      if (contact && allowed === 'notify') {
        await this.replies.send(contact, this.replies.text(contact, 'tooMany'));
      } else if (contact) {
        await this.respond(contact, message);
      }
      await this.finish(eventId, contact ? 'SUCCEEDED' : 'SKIPPED');
    } catch (error) {
      const name = error instanceof Error ? error.name : 'UnknownError';
      this.logger.error(`WhatsApp message failed: ${name}`);
      if (eventId) {
        await this.finish(eventId, 'FAILED', name).catch(() => undefined);
      }
      if (contact) {
        await this.replies
          .send(contact, this.replies.text(contact, 'problem'))
          .catch(() => undefined);
      }
    }
  }

  private async respond(sender: Contact, received: InboundWhatsApp) {
    if (sender.viewer.actor) return this.serve(sender, received);
    const checked = await this.verification.take(sender, received);
    if (!checked) return;
    const { contact, message, draftId } = checked;
    if (draftId) await this.reviews.send(contact, draftId);
    if (message) await this.serve(contact, message);
  }

  private async serve(contact: Contact, message: InboundWhatsApp) {
    let { text } = message;
    if (message.file) {
      const file = await this.files.save(contact, message.file);
      if (!file.saved) return this.say(contact, 'fileFailed');
      if (message.file.voiceNote) {
        if (!file.spoken) return this.say(contact, 'voiceFailed');
        text = file.spoken;
      } else if (!text) {
        return this.say(contact, 'fileSaved');
      }
    } else if (message.location) {
      const { name, latitude, longitude } = message.location;
      text = `📍 ${[name, `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`].filter(Boolean).join(' · ')}`;
    }
    if (!text) return;
    const { id, quotedId } = message;
    // A spoken "one" or "stop" is part of a complaint. Only typed text can confirm or command.
    if (message.text && !message.file) {
      const command = readCommand(text);
      if (command) return this.commands.run(contact, command);
      const choice = readChoice(text);
      const handled =
        choice &&
        (await this.choices.answer(contact, choice, { id, text, quotedId }));
      if (handled) return;
    }
    await this.assistant.reply(contact, id, text);
  }

  private async say(
    contact: Contact,
    name: 'fileFailed' | 'fileSaved' | 'voiceFailed',
  ) {
    await this.replies.send(contact, this.replies.text(contact, name));
  }

  /** WhatsApp repeats messages after a reconnect. Null for one that was already taken. */
  private async claim({
    chatId,
    id,
    file,
    location,
  }: InboundWhatsApp): Promise<string | null> {
    try {
      const event = await this.prisma.inboundEvent.create({
        data: {
          provider: 'whatsapp',
          externalEventId: `${chatId}:${id}`,
          type: file ? 'file' : location ? 'location' : 'text',
          status: 'RUNNING',
        },
        select: { id: true },
      });
      return event.id;
    } catch (error) {
      if (isPrismaError(error, 'P2002')) return null;
      throw error;
    }
  }

  private async finish(
    id: string,
    status: 'SUCCEEDED' | 'SKIPPED' | 'FAILED',
    lastError: string | null = null,
  ) {
    await this.prisma.inboundEvent.update({
      where: { id },
      data: { status, lastError, processedAt: new Date() },
    });
  }
}
