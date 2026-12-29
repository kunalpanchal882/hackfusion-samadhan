import { listNotificationsSchema } from '@hackfusion/shared';
import {
  Controller,
  Get,
  HttpCode,
  type MessageEvent,
  Param,
  Post,
  Query,
  Sse,
} from '@nestjs/common';
import type { Observable } from 'rxjs';
import type { z } from 'zod';
import { type Actor, CurrentActor } from '../../auth/decorators/actor.js';
import { InboxService } from '../services/inbox.service.js';
import { LiveUpdatesService } from '../services/live-updates.service.js';

@Controller('notifications')
export class NotificationsController {
  constructor(
    private readonly inbox: InboxService,
    private readonly live: LiveUpdatesService,
  ) {}

  @Get()
  list(
    @CurrentActor() actor: Actor,
    @Query({ schema: listNotificationsSchema })
    query: z.output<typeof listNotificationsSchema>,
  ) {
    return this.inbox.list(actor.userId, query);
  }

  /** Sends an `inbox` event on connect and after every change. */
  @Sse('stream')
  stream(@CurrentActor() actor: Actor): Observable<MessageEvent> {
    return this.live.stream(actor);
  }

  @HttpCode(204)
  @Post('read-all')
  markAllRead(@CurrentActor() actor: Actor) {
    return this.inbox.markAllRead(actor.userId);
  }

  @HttpCode(204)
  @Post(':id/read')
  markRead(@CurrentActor() actor: Actor, @Param('id') id: string) {
    return this.inbox.markRead(actor.userId, id);
  }
}
