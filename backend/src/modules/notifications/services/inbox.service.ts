import type {
  InboxItem,
  listNotificationsSchema,
  Page,
} from '@hackfusion/shared';
import { Injectable, NotFoundException } from '@nestjs/common';
import type { z } from 'zod';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { announceInbox } from '../../case-core/case-events.js';
import { toInboxItem, withCase } from '../mappers/notification.mapper.js';

@Injectable()
export class InboxService {
  constructor(private readonly prisma: PrismaService) {}

  async list(
    userId: string,
    { filter, cursor, limit }: z.output<typeof listNotificationsSchema>,
  ): Promise<Page<InboxItem>> {
    const [{ language }, items] = await Promise.all([
      this.prisma.user.findUniqueOrThrow({
        where: { id: userId },
        select: { language: true },
      }),
      this.prisma.notification.findMany({
        where: {
          recipientId: userId,
          ...(filter === 'unread' && { readAt: null }),
        },
        include: withCase,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: limit + 1,
        ...(cursor && { cursor: { id: cursor }, skip: 1 }),
      }),
    ]);
    const page = items.slice(0, limit);
    return {
      items: page.flatMap((item) => toInboxItem(item, language) ?? []),
      nextCursor: items.length > limit ? page[page.length - 1].id : null,
    };
  }

  countUnread(userId: string): Promise<number> {
    return this.prisma.notification.count({
      where: { recipientId: userId, readAt: null },
    });
  }

  async markRead(userId: string, id: string): Promise<void> {
    const owned = await this.prisma.notification.findFirst({
      where: { id, recipientId: userId },
      select: { id: true },
    });
    if (!owned) throw new NotFoundException('Notification not found');
    await this.read(userId, { id });
  }

  async markAllRead(userId: string): Promise<void> {
    await this.read(userId, {});
  }

  /** Also tells the person's other open tabs. */
  private async read(userId: string, which: { id?: string }) {
    await this.prisma.$transaction(async (tx) => {
      await tx.notification.updateMany({
        where: { ...which, recipientId: userId, readAt: null },
        data: { readAt: new Date() },
      });
      await announceInbox(tx, [userId]);
    });
  }
}
