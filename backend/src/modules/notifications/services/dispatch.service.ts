import { Injectable } from '@nestjs/common';
import { CryptoService } from '../../../common/crypto.service.js';
import { PRIVATE_MESSAGE } from '../../../constants/notifications/citizen-messages.js';
import { DISPATCH_BATCH } from '../../../constants/notifications/delivery.js';
import {
  messageFor,
  STAFF_EMAIL_TOPICS,
} from '../../../constants/notifications/topics.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { channelsFor } from '../domain/channels.js';
import {
  type NotificationWithCase,
  withCase,
} from '../mappers/notification.mapper.js';
import { RecipientsService } from './recipients.service.js';
import { TemplatesService } from './templates.service.js';

const include = {
  ...withCase,
  recipient: { select: { language: true } },
} satisfies Prisma.NotificationInclude;

/** Turns each new notification into one delivery per external channel. */
@Injectable()
export class DispatchService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly recipients: RecipientsService,
    private readonly templates: TemplatesService,
    private readonly crypto: CryptoService,
  ) {}

  async run(): Promise<number> {
    return this.prisma.$transaction(async (tx) => {
      const claimed = await tx.$queryRaw<{ id: string }[]>`
        SELECT id FROM "Notification" WHERE "dispatchedAt" IS NULL
        ORDER BY "createdAt" LIMIT ${DISPATCH_BATCH} FOR UPDATE SKIP LOCKED`;
      const ids = claimed.map(({ id }) => id);
      if (ids.length === 0) return 0;
      const items = await tx.notification.findMany({
        where: { id: { in: ids } },
        include,
      });
      for (const item of items) await this.createDeliveries(tx, item);
      await tx.notification.updateMany({
        where: { id: { in: ids } },
        data: { dispatchedAt: new Date() },
      });
      return ids.length;
    });
  }

  private async createDeliveries(
    tx: Prisma.TransactionClient,
    item: NotificationWithCase & {
      recipient: { language: 'EN' | 'HI' | 'MR' };
    },
  ) {
    const found = await this.recipients.find(item.recipientId, tx);
    const known = messageFor(item.topic);
    if (!found || !known) return;
    const channels = channelsFor(
      found.recipient,
      STAFF_EMAIL_TOPICS.has(item.topic),
      replyChannelOf(item),
    );
    const isPrivate =
      item.grievance?.sensitive || item.grievance?.identityHiding;
    const { language } = item.recipient;
    for (const channel of channels) {
      const destination = found.destinations[channel];
      if (!destination) continue;
      await tx.notificationDelivery.create({
        data: {
          notificationId: item.id,
          channel,
          destinationEncrypted: this.crypto.encrypt(destination),
          templateId: await this.templates.currentId(
            tx,
            isPrivate ? 'private' : item.topic,
            language,
            channel,
            (isPrivate ? PRIVATE_MESSAGE : known)[language],
          ),
        },
      });
    }
  }
}

/** The citizen's answer to the V4 intake question about this complaint. */
export const replyChannelOf = (item: NotificationWithCase): unknown =>
  (item.grievance?.answers as { channel?: unknown } | undefined)?.channel;
