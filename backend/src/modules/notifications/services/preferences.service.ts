import type {
  ChannelPreference,
  ExternalChannel,
  setPreferenceSchema,
} from '@hackfusion/shared';
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { z } from 'zod';
import { CASE_UPDATES } from '../../../constants/notifications/topics.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { maskDestination } from '../domain/render.js';
import { RecipientsService } from './recipients.service.js';

const CHANNELS: ExternalChannel[] = ['WHATSAPP', 'SMS', 'EMAIL'];

@Injectable()
export class PreferencesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly recipients: RecipientsService,
  ) {}

  async list(userId: string): Promise<ChannelPreference[]> {
    const { recipient, destinations } = await this.load(userId);
    return CHANNELS.map((channel) => {
      const destination = destinations[channel];
      return {
        channel,
        enabled: recipient.selected.includes(channel),
        available: this.recipients.isAvailable(channel),
        destination: destination ? maskDestination(destination) : null,
      };
    });
  }

  async set(
    userId: string,
    { channel, enabled }: z.output<typeof setPreferenceSchema>,
  ): Promise<ChannelPreference[]> {
    const { destinations } = await this.load(userId);
    const destination = destinations[channel];
    const key = {
      userId_topic_channel: { userId, topic: CASE_UPDATES, channel },
    };
    const now = new Date();
    if (!enabled) {
      // Turning a channel off always works, even after the destination is gone.
      await this.prisma.notificationPreference.updateMany({
        where: { userId, topic: CASE_UPDATES, channel, enabled: true },
        data: { enabled: false, revokedAt: now },
      });
      return this.list(userId);
    }
    if (!destination) {
      throw new ConflictException(
        channel === 'EMAIL'
          ? 'Confirm your email address first'
          : 'This channel is not available',
      );
    }
    const consent = {
      enabled: true,
      destinationHash: this.recipients.hash(channel, destination),
      consentedAt: now,
      revokedAt: null,
    };
    await this.prisma.notificationPreference.upsert({
      where: key,
      create: { userId, topic: CASE_UPDATES, channel, ...consent },
      update: consent,
    });
    return this.list(userId);
  }

  private async load(userId: string) {
    const found = await this.recipients.find(userId);
    if (!found) throw new NotFoundException('Account not found');
    return found;
  }
}
