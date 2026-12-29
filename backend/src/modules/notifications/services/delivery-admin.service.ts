import type {
  DeliveryItem,
  listDeliveriesSchema,
  Page,
} from '@hackfusion/shared';
import { Injectable, NotFoundException } from '@nestjs/common';
import type { z } from 'zod';
import { PrismaService } from '../../../prisma/prisma.service.js';

@Injectable()
export class DeliveryAdminService {
  constructor(private readonly prisma: PrismaService) {}

  /** Leaves out the destination and the recipient. Admins do not need either to retry. */
  async list({
    status,
    cursor,
    limit,
  }: z.output<typeof listDeliveriesSchema>): Promise<Page<DeliveryItem>> {
    const items = await this.prisma.notificationDelivery.findMany({
      where: { status },
      include: { notification: { select: { topic: true } } },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: limit + 1,
      ...(cursor && { cursor: { id: cursor }, skip: 1 }),
    });
    const page = items.slice(0, limit);
    return {
      items: page.map((item) => ({
        id: item.id,
        channel: item.channel,
        topic: item.notification.topic,
        status: item.status,
        retryCount: item.retryCount,
        lastError: item.lastError,
        createdAt: item.createdAt.toISOString(),
      })),
      nextCursor: items.length > limit ? page[page.length - 1].id : null,
    };
  }

  async retry(id: string): Promise<void> {
    const { count } = await this.prisma.notificationDelivery.updateMany({
      where: { id, status: 'FAILED' },
      data: {
        status: 'QUEUED',
        retryCount: 0,
        nextAttemptAt: new Date(),
        failedAt: null,
      },
    });
    if (count === 0)
      throw new NotFoundException('No failed delivery with this ID');
  }
}
