import type { WhatsAppLink } from '@hackfusion/shared';
import {
  Logger,
  type OnApplicationBootstrap,
  type OnApplicationShutdown,
} from '@nestjs/common';
import {
  type ConnectionState,
  DisconnectReason,
  jidDecode,
  makeCacheableSignalKeyStore,
  makeWASocket,
  type WASocket,
} from 'baileys';
import { quietLogger } from './quiet-logger.js';
import { readInbound, toChatId } from './inbound-message.js';
import type { SessionStore } from './session-store.js';
import {
  type InboundHandler,
  type WhatsAppMessage,
  WhatsAppSender,
} from './whatsapp.sender.js';
import type { SingleHolder } from './single-holder.js';

const RETRY_HOLD_MS = 30_000;
const PROBLEMS: Record<number, WhatsAppLink['problem']> = {
  [DisconnectReason.loggedOut]: 'logged_out',
  [DisconnectReason.forbidden]: 'refused',
  [DisconnectReason.multideviceMismatch]: 'refused',
  [DisconnectReason.connectionReplaced]: 'used_elsewhere',
};
const UNLINKED: WhatsAppLink = {
  state: 'unlinked',
  qr: null,
  phone: null,
  problem: null,
};

/** One linked WhatsApp account. Baileys reconnects by itself where that helps. */
export class BaileysWhatsApp
  extends WhatsAppSender
  implements OnApplicationBootstrap, OnApplicationShutdown
{
  private readonly logger = new Logger(BaileysWhatsApp.name);
  private socket: WASocket | null = null;
  private current: WhatsAppLink = UNLINKED;
  private handler: InboundHandler | null = null;
  private lost: (() => Promise<void>) | null = null;
  private retry: NodeJS.Timeout | undefined;

  constructor(
    private readonly store: SessionStore,
    private readonly holder: SingleHolder,
  ) {
    super();
  }

  /** True while linked, also during a short disconnect: the queue retries those messages. */
  get available(): boolean {
    return ['connecting', 'connected'].includes(this.current.state);
  }

  status = () => this.current;
  onMessage(handler: InboundHandler) {
    this.handler = handler;
  }
  onLost(handler: () => Promise<void>) {
    this.lost = handler;
  }

  async onApplicationBootstrap() {
    const { linked } = await this.store.load();
    if (linked) await this.resume();
  }

  async onApplicationShutdown() {
    clearTimeout(this.retry);
    await this.close();
    await this.holder.release();
  }

  async link() {
    if (['connecting', 'connected', 'scan'].includes(this.current.state)) {
      return;
    }
    if (!(await this.holder.take())) {
      this.current = { ...UNLINKED, problem: 'used_elsewhere' };
      return;
    }
    // An ended session cannot be used again, and WhatsApp shows a code only for an empty one.
    await this.close();
    await this.store.clear();
    this.current = { ...UNLINKED, state: 'connecting' };
    await this.connect();
  }

  async unlink() {
    const { socket } = this;
    // Forgotten first, so ending it on purpose does not look like a lost account.
    this.socket = null;
    clearTimeout(this.retry);
    this.current = UNLINKED;
    await socket?.logout().catch(() => undefined);
    await this.store.clear();
    await this.holder.release();
  }

  async send({ to, body }: WhatsAppMessage) {
    if (!this.socket || this.current.state !== 'connected') {
      throw new Error('WhatsApp is not connected');
    }
    const sent = await this.socket.sendMessage(toChatId(to), { text: body });
    if (!sent?.key.id) throw new Error('WhatsApp did not accept the message');
    return { providerMessageId: sent.key.id };
  }

  /** Another server may still hold the number, for example during a restart. */
  private async resume() {
    this.current = { ...UNLINKED, state: 'connecting' };
    if (await this.holder.take()) return this.connect();
    this.retry = setTimeout(() => {
      this.resume().catch((error: unknown) =>
        this.logger.error(`WhatsApp did not start: ${String(error)}`),
      );
    }, RETRY_HOLD_MS).unref();
  }

  private async connect() {
    const { state } = await this.store.load();
    const logger = quietLogger;
    const socket = makeWASocket({
      logger,
      auth: {
        creds: state.creds,
        keys: makeCacheableSignalKeyStore(state.keys, logger),
      },
      autoConnect: false,
      markOnlineOnConnect: false,
      syncFullHistory: false,
    });
    this.socket = socket;
    socket.ev.on('creds.update', () => {
      this.store
        .saveCreds(state.creds)
        .catch(() => this.logger.error('WhatsApp session was not saved'));
    });
    socket.ev.on('connection.update', (update) => {
      if (this.socket === socket) this.onConnection(socket, update);
    });
    socket.ev.on('messages.upsert', ({ messages }) => {
      for (const message of messages) {
        const inbound = readInbound(message, () =>
          socket.downloadMediaMessage(
            message,
            'buffer',
            {},
            { logger, reuploadRequest: socket.updateMediaMessage },
          ),
        );
        if (inbound) this.receive(inbound);
      }
    });
    // Settles much later, once someone scanned the code. `onConnection` reports the result.
    socket.connect().catch(() => undefined);
  }

  private receive(inbound: Parameters<InboundHandler>[0]) {
    this.handler?.(inbound).catch((error: unknown) => {
      const name = error instanceof Error ? error.name : 'UnknownError';
      this.logger.error(`WhatsApp message not handled: ${name}`);
    });
  }

  private onConnection(
    socket: WASocket,
    { connection, qr, lastDisconnect }: Partial<ConnectionState>,
  ) {
    if (qr) this.current = { ...UNLINKED, state: 'scan', qr };
    if (connection === 'open') {
      const user = jidDecode(socket.user?.id)?.user;
      this.current = {
        ...UNLINKED,
        state: 'connected',
        phone: user ? `+${user}` : null,
      };
    }
    if (connection !== 'close') return;
    const code = statusCode(lastDisconnect?.error);
    const problem = PROBLEMS[code];
    if (problem) {
      this.logger.warn(`WhatsApp stopped with code ${code}`);
      this.current = { ...UNLINKED, problem };
      this.lost?.().catch(() => undefined);
    } else if (
      this.current.state === 'scan' &&
      code !== DisconnectReason.restartRequired
    ) {
      this.current = { ...UNLINKED, problem: 'code_expired' };
    } else {
      this.current = { ...this.current, state: 'connecting', qr: null };
    }
  }

  private async close() {
    const { socket } = this;
    this.socket = null;
    await socket?.disconnect().catch(() => undefined);
  }
}

const statusCode = (error: unknown): number =>
  (error as { output?: { statusCode?: number } } | undefined)?.output
    ?.statusCode ?? 0;
