import type { ExternalChannel, Language } from '@hackfusion/shared';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { CryptoService } from '../../../common/crypto.service.js';
import { ENV } from '../../../config/config.module.js';
import type { Env } from '../../../config/env.js';
import {
  DELIVERY_BATCH,
  DELIVERY_LEASE_MS,
  RETRY_AFTER_MS,
} from '../../../constants/notifications/delivery.js';
import {
  RESOLUTION_TOPICS,
  STAFF_EMAIL_TOPICS,
} from '../../../constants/notifications/topics.js';
import { WHATSAPP_TEXT } from '../../../constants/whatsapp-messages.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import { EmailSender } from '../../../integrations/email/email.sender.js';
import { SmsSender } from '../../../integrations/sms/sms.sender.js';
import { WhatsAppSender } from '../../../integrations/whatsapp/whatsapp.sender.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { activeStaff } from '../../case-core/assignment.js';
import { notify } from '../../case-core/case-events.js';
import { channelsFor } from '../domain/channels.js';
import { render } from '../domain/render.js';
import { nextAttempt } from '../domain/retry.js';
import { valuesOf, withCase } from '../mappers/notification.mapper.js';
import { replyChannelOf } from './dispatch.service.js';
import { RecipientsService } from './recipients.service.js';

const include = {
  template: true,
  notification: { include: withCase },
} satisfies Prisma.NotificationDeliveryInclude;
type Delivery = Prisma.NotificationDeliveryGetPayload<{
  include: typeof include;
}>;

interface Sent {
  provider: string;
  providerMessageId?: string;
}

/** Sends queued messages, one at a time, outside any transaction. */
@Injectable()
export class DeliveryService {
  private readonly logger = new Logger(DeliveryService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly recipients: RecipientsService,
    private readonly crypto: CryptoService,
    private readonly sms: SmsSender,
    private readonly email: EmailSender,
    private readonly whatsapp: WhatsAppSender,
    @Inject(ENV) private readonly env: Env,
  ) {}

  async run(): Promise<number> {
    const claimed = await this.claim();
    for (const delivery of claimed) await this.process(delivery);
    return claimed.length;
  }

  /**
   * The lease lets another run take over if this process stops halfway. Nobody knows whether that
   * message went out, so each takeover counts as an attempt and cannot repeat without end.
   */
  private async claim(): Promise<Delivery[]> {
    const leaseUntil = new Date(Date.now() + DELIVERY_LEASE_MS);
    const claimed = await this.prisma.$queryRaw<{ id: string }[]>`
      UPDATE "NotificationDelivery"
      SET "retryCount" = "retryCount" + CASE WHEN status = 'PROCESSING' THEN 1 ELSE 0 END,
          status = 'PROCESSING', "leaseUntil" = ${leaseUntil}, "updatedAt" = now()
      WHERE id IN (
        SELECT id FROM "NotificationDelivery"
        WHERE (status = 'QUEUED' AND "nextAttemptAt" <= now())
           OR (status = 'PROCESSING' AND "leaseUntil" < now())
        ORDER BY "nextAttemptAt" LIMIT ${DELIVERY_BATCH}
        FOR UPDATE SKIP LOCKED
      )
      RETURNING id`;
    return this.prisma.notificationDelivery.findMany({
      where: { id: { in: claimed.map(({ id }) => id) } },
      include,
      orderBy: { createdAt: 'asc' },
    });
  }

  private async process(delivery: Delivery) {
    const { id, channel } = delivery;
    if (delivery.retryCount > RETRY_AFTER_MS.length) {
      await this.finish(id, {
        status: 'FAILED',
        failedAt: new Date(),
        lastError: 'Interrupted too many times',
      });
      await this.tellAdmins(channel);
      return;
    }
    const to = this.crypto.decrypt(delivery.destinationEncrypted);
    if (!(await this.isStillWanted(delivery, to))) {
      await this.finish(id, { status: 'SUPPRESSED' });
      return;
    }
    let sent: Sent;
    try {
      sent = await this.send(channel, to, delivery);
    } catch (error) {
      await this.recordFailure(delivery, error);
      return;
    }
    // Outside the `try`: the message has left, so a problem saving this is not a failed send.
    await this.finish(id, { status: 'SENT', sentAt: new Date(), ...sent });
  }

  /** Checked again just before sending, because people change their mind and their number. */
  private async isStillWanted({ channel, notification }: Delivery, to: string) {
    const found = await this.recipients.find(notification.recipientId);
    if (found?.destinations[channel] !== to) return false;
    return channelsFor(
      found.recipient,
      STAFF_EMAIL_TOPICS.has(notification.topic),
      replyChannelOf(notification),
    ).includes(channel);
  }

  private async send(
    channel: ExternalChannel,
    to: string,
    { template, notification }: Delivery,
  ): Promise<Sent> {
    const link = new URL('/updates', this.env.FRONTEND_URL).href;
    const message = `${render(template.body, valuesOf(notification))}\n${link}`;
    switch (channel) {
      case 'SMS':
        return {
          provider: 'sms',
          ...(await this.sms.send({ to, body: message })),
        };
      case 'WHATSAPP':
        return {
          provider: 'whatsapp',
          ...(await this.whatsapp.send({
            to,
            body: [message, ...replyHint(template.language, notification)].join(
              '\n\n',
            ),
          })),
        };
      case 'EMAIL':
        await this.email.send({ to, subject: template.subject!, message });
        return { provider: 'email' };
    }
  }

  private async recordFailure(delivery: Delivery, error: unknown) {
    const retryCount = delivery.retryCount + 1;
    const retryAt = nextAttempt(retryCount, new Date());
    const lastError = String(error).slice(0, 300);
    this.logger.warn(
      `${delivery.channel} delivery ${delivery.id} failed ${retryCount} time(s): ${lastError}`,
    );
    await this.finish(delivery.id, {
      retryCount,
      lastError,
      ...(retryAt
        ? { status: 'QUEUED', nextAttemptAt: retryAt }
        : { status: 'FAILED', failedAt: new Date() }),
    });
    if (!retryAt) await this.tellAdmins(delivery.channel);
  }

  /** Once per channel and day, so an outage does not flood the inbox. */
  private async tellAdmins(channel: ExternalChannel) {
    await this.prisma.$transaction(async (tx) => {
      const admins = await activeStaff(tx, 'ADMIN');
      await notify(
        tx,
        admins.map(({ id }) => id),
        {
          topic: 'delivery.failed',
          key: `${channel}:${new Date().toISOString().slice(0, 10)}`,
        },
      );
    });
  }

  private async finish(
    id: string,
    data: Prisma.NotificationDeliveryUpdateInput,
  ) {
    await this.prisma.notificationDelivery.update({
      where: { id },
      data: { leaseUntil: null, ...data },
    });
  }
}

/** A protected complaint is only answered on the website, after signing in. */
const replyHint = (
  language: Language,
  { topic, grievance }: Delivery['notification'],
): string[] =>
  RESOLUTION_TOPICS.includes(topic) &&
  !grievance?.sensitive &&
  !grievance?.identityHiding
    ? [WHATSAPP_TEXT[language].resolutionChoices]
    : [];
