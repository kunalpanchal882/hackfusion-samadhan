import { Injectable } from '@nestjs/common';
import {
  STATUS_TEXT,
  type WhatsAppText,
} from '../../../constants/whatsapp-messages.js';
import { STATUS_LIST_SIZE } from '../../../constants/whatsapp.js';
import type { Actor } from '../../auth/decorators/actor.js';
import { CaseQueriesService } from '../../cases/services/case-queries.service.js';
import { PreferencesService } from '../../notifications/services/preferences.service.js';
import type { Command } from '../domain/commands.js';
import { shortDate } from '../domain/summary.js';
import { type Contact, ContactsService } from './contacts.service.js';
import { RepliesService } from './replies.service.js';

/** The fixed words that work without the assistant. */
@Injectable()
export class CommandsService {
  constructor(
    private readonly contacts: ContactsService,
    private readonly preferences: PreferencesService,
    private readonly queries: CaseQueriesService,
    private readonly replies: RepliesService,
  ) {}

  async run(contact: Contact, command: Command): Promise<void> {
    if (command.name === 'language') {
      await this.contacts.setLanguage(contact, command.language);
      const changed = { ...contact, language: command.language };
      await this.say(changed, 'language');
      return;
    }
    if (command.name === 'help') return this.say(contact, 'help');
    const { actor } = contact.viewer;
    if (!actor) {
      // Nothing is ever sent to an unknown person on our own initiative, so STOP is already true.
      return this.say(
        contact,
        command.name === 'stop' ? 'stopped' : 'statusVerify',
      );
    }
    if (command.name === 'status') {
      await this.replies.send(contact, await this.status(contact, actor));
      return;
    }
    const enabled = command.name === 'start';
    await this.preferences.set(actor.userId, { channel: 'WHATSAPP', enabled });
    await this.say(contact, enabled ? 'started' : 'stopped');
  }

  async hasUpdates(userId: string): Promise<boolean> {
    const choices = await this.preferences.list(userId);
    return choices.some((c) => c.channel === 'WHATSAPP' && c.enabled);
  }

  private async say(contact: Contact, name: keyof WhatsAppText) {
    const link = this.replies.link('/sign-in');
    await this.replies.send(
      contact,
      this.replies.text(contact, name, { link }),
    );
  }

  private async status(contact: Contact, actor: Actor): Promise<string> {
    const { items } = await this.queries.list(actor, {
      filter: 'all',
      limit: 50,
    });
    const cases = await Promise.all(
      items
        .filter((item) => item.reference)
        .slice(0, STATUS_LIST_SIZE)
        .map(({ id }) => this.queries.get({ actor }, id)),
    );
    if (cases.length === 0) return this.replies.text(contact, 'statusNone');
    const { language } = contact;
    const open = cases.filter((item) => !item.identityProtected);
    const lines = open.map((item) =>
      this.replies.text(contact, 'statusItem', {
        ref: item.reference!,
        status: STATUS_TEXT[language][item.status],
        dueDate: shortDate(item.escalationDueAt ?? item.dueAt, language),
      }),
    );
    // Someone else may read this phone, so a protected complaint is never named here.
    if (open.length < cases.length) {
      const link = this.replies.link('/sign-in');
      lines.push(this.replies.text(contact, 'statusPrivate', { link }));
    }
    return lines.join('\n');
  }
}
