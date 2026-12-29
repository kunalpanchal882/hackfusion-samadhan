import type { InboxEvent } from '@hackfusion/shared';
import {
  Inject,
  Injectable,
  Logger,
  type MessageEvent,
  type OnModuleDestroy,
  type OnModuleInit,
} from '@nestjs/common';
import { Client } from 'pg';
import {
  concatMap,
  filter,
  interval,
  map,
  merge,
  type Observable,
  startWith,
  Subject,
  takeUntil,
  takeWhile,
} from 'rxjs';
import { ENV } from '../../../config/config.module.js';
import type { Env } from '../../../config/env.js';
import { STREAM_HEARTBEAT_MS } from '../../../constants/notifications/delivery.js';
import type { Actor } from '../../auth/decorators/actor.js';
import { SessionsService } from '../../auth/services/sessions.service.js';
import { INBOX_CHANNEL } from '../../case-core/case-events.js';
import { InboxService } from './inbox.service.js';

const RECONNECT_MS = 2_000;

/**
 * Pushes "your inbox changed" to open browsers. PostgreSQL announces a change only after its
 * transaction commits, so nobody hears about work that was rolled back, and no Redis is needed.
 * The stream carries only a count. The database stays the source of truth.
 */
@Injectable()
export class LiveUpdatesService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(LiveUpdatesService.name);
  /** A user ID, or null when every open browser should check again. */
  private readonly changes = new Subject<string | null>();
  private readonly stopped = new Subject<void>();
  private client: Client | null = null;
  private stopping = false;

  constructor(
    private readonly inbox: InboxService,
    private readonly sessions: SessionsService,
    @Inject(ENV) private readonly env: Env,
  ) {}

  async onModuleInit() {
    await this.listen();
  }

  async onModuleDestroy() {
    this.stopping = true;
    // Open streams would otherwise keep the server from closing.
    this.stopped.next();
    await this.client?.end();
  }

  stream(actor: Actor): Observable<MessageEvent> {
    const inbox = this.changes.pipe(
      filter((userId) => userId === null || userId === actor.userId),
      startWith(null),
      concatMap(() => this.inbox.countUnread(actor.userId)),
      map((unread) => ({
        type: 'inbox',
        data: { unread } satisfies InboxEvent,
      })),
    );
    // Keeps proxies from closing a quiet stream, and ends it after sign-out or a disabled account.
    const heartbeat = interval(STREAM_HEARTBEAT_MS).pipe(
      concatMap(() => this.sessions.isActive(actor.sessionId)),
      map((active) => (active ? { comment: 'still here' } : null)),
    );
    return merge(inbox, heartbeat).pipe(
      takeWhile((event) => event !== null),
      takeUntil(this.stopped),
    );
  }

  private async listen() {
    const client = new Client({ connectionString: this.env.DATABASE_URL });
    client.on('notification', ({ payload }) => {
      if (payload) this.changes.next(payload);
    });
    client.on('error', (error) => {
      this.logger.warn(`Live update connection lost: ${error.message}`);
    });
    client.on('end', () => this.reconnect());
    await client.connect();
    await client.query(`LISTEN ${INBOX_CHANNEL}`);
    this.client = client;
  }

  private reconnect() {
    if (this.stopping) return;
    setTimeout(() => {
      if (this.stopping) return;
      this.listen()
        // Changes may have been missed in between, so everyone checks again.
        .then(() => this.changes.next(null))
        .catch(() => this.reconnect());
    }, RECONNECT_MS).unref();
  }
}
