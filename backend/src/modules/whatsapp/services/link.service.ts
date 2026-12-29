import type { WhatsAppLink } from '@hackfusion/shared';
import { Injectable, type OnModuleInit } from '@nestjs/common';
import { WhatsAppSender } from '../../../integrations/whatsapp/whatsapp.sender.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Actor } from '../../auth/decorators/actor.js';
import { activeStaff } from '../../case-core/assignment.js';
import { notify } from '../../case-core/case-events.js';

/** Links the helpline's WhatsApp account, and tells admins when it stops working. */
@Injectable()
export class LinkService implements OnModuleInit {
  constructor(
    private readonly prisma: PrismaService,
    private readonly whatsapp: WhatsAppSender,
  ) {}

  onModuleInit() {
    this.whatsapp.onLost(() => this.tellAdmins());
  }

  status(): WhatsAppLink {
    return this.whatsapp.status();
  }

  async link(actor: Actor): Promise<WhatsAppLink> {
    await this.whatsapp.link();
    await this.audit(actor, 'WHATSAPP_LINK_STARTED');
    return this.status();
  }

  async unlink(actor: Actor): Promise<WhatsAppLink> {
    await this.whatsapp.unlink();
    await this.audit(actor, 'WHATSAPP_UNLINKED');
    return this.status();
  }

  private async audit(actor: Actor, action: string) {
    await this.prisma.auditLog.create({
      data: {
        actor: 'HUMAN_OFFICER',
        userId: actor.userId,
        action,
        entityType: 'WhatsApp',
        entityId: 'helpline',
        summary: `${action} by ${actor.role}`,
      },
    });
  }

  private async tellAdmins() {
    await this.prisma.$transaction(async (tx) => {
      const admins = await activeStaff(tx, 'ADMIN');
      await notify(
        tx,
        admins.map(({ id }) => id),
        { topic: 'whatsapp.unlinked', key: new Date().toISOString() },
      );
    });
  }
}
