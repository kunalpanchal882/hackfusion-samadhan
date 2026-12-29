import type { ExternalChannel } from '@hackfusion/shared';
import { Injectable } from '@nestjs/common';
import { CryptoService } from '../../../common/crypto.service.js';
import { CASE_UPDATES } from '../../../constants/notifications/topics.js';
import type {
  NotificationPreference,
  Prisma,
} from '../../../generated/prisma/client.js';
import { WhatsAppSender } from '../../../integrations/whatsapp/whatsapp.sender.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Recipient } from '../domain/channels.js';

export type Destinations = Partial<Record<ExternalChannel, string>>;

const CHANNELS: ExternalChannel[] = ['WHATSAPP', 'SMS', 'EMAIL'];

/** Knows where a person can be reached now, and which channels they chose. */
@Injectable()
export class RecipientsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: CryptoService,
    private readonly whatsapp: WhatsAppSender,
  ) {}

  /** Null for a missing or disabled account. */
  async find(
    userId: string,
    db: Prisma.TransactionClient = this.prisma,
  ): Promise<{
    recipient: Recipient;
    destinations: Destinations;
  } | null> {
    const user = await db.user.findUnique({
      where: { id: userId, disabledAt: null },
      include: { preferences: { where: { topic: CASE_UPDATES } } },
    });
    if (!user) return null;
    const phone = user.phoneVerifiedAt ? user.phone : null;
    const email = user.emailVerifiedAt ? user.email : null;
    const destinations: Destinations = {
      ...(phone && { SMS: phone }),
      ...(phone && this.whatsapp.available && { WHATSAPP: phone }),
      ...(email && { EMAIL: email }),
    };
    return {
      destinations,
      recipient: {
        role: user.role,
        hasVerifiedEmail: email !== null,
        hasVerifiedPhone: phone !== null,
        selected: CHANNELS.filter((channel) =>
          this.isSelected(channel, destinations[channel], user.preferences),
        ),
      },
    };
  }

  isAvailable(channel: ExternalChannel): boolean {
    return channel !== 'WHATSAPP' || this.whatsapp.available;
  }

  /** Consent belongs to one destination, so a new phone or email needs a new choice. */
  hash(channel: ExternalChannel, destination: string): string {
    return this.crypto.keyedHash(
      channel === 'EMAIL' ? 'email' : 'phone',
      destination,
    );
  }

  private isSelected(
    channel: ExternalChannel,
    destination: string | undefined,
    preferences: NotificationPreference[],
  ): boolean {
    const choice = preferences.find((p) => p.channel === channel);
    return (
      destination !== undefined &&
      choice?.enabled === true &&
      choice.destinationHash === this.hash(channel, destination)
    );
  }
}
