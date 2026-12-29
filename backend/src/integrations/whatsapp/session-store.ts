import {
  type AuthenticationCreds,
  type AuthenticationState,
  BufferJSON,
  initAuthCreds,
  proto,
  type SignalDataTypeMap,
} from 'baileys';
import type { CryptoService } from '../../common/crypto.service.js';
import type { PrismaService } from '../../prisma/prisma.service.js';

const PROVIDER = 'whatsapp';
const CREDS = 'creds';

interface Row {
  key: string;
  value: unknown;
}

/**
 * Keeps the WhatsApp session in Postgres, encrypted. Whoever has it can read and send messages as
 * our number, so it never leaves this class in plain form.
 */
export class SessionStore {
  /** Writes run in order, so an older value never lands on top of a newer one. */
  private writing: Promise<unknown> = Promise.resolve();

  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: CryptoService,
  ) {}

  async load(): Promise<{ state: AuthenticationState; linked: boolean }> {
    const saved = await this.read(CREDS);
    const creds = (saved ?? initAuthCreds()) as AuthenticationCreds;
    return {
      linked: creds.me !== undefined,
      state: {
        creds,
        keys: {
          get: (type, ids) => this.keys(type, ids),
          set: (data) =>
            this.write(
              Object.entries(data).flatMap(([type, entries]) =>
                Object.entries(entries ?? {}).map(([id, value]) => ({
                  key: `${type}:${id}`,
                  value,
                })),
              ),
            ),
          listIds: (type) => this.listIds(type),
        },
      },
    };
  }

  saveCreds(creds: AuthenticationCreds) {
    return this.write([{ key: CREDS, value: creds }]);
  }

  async clear() {
    await this.writing.catch(() => undefined);
    await this.prisma.providerCredential.deleteMany({
      where: { provider: PROVIDER },
    });
  }

  private async keys<T extends keyof SignalDataTypeMap>(
    type: T,
    ids: string[],
  ): Promise<{ [id: string]: SignalDataTypeMap[T] }> {
    const rows = await this.prisma.providerCredential.findMany({
      where: {
        provider: PROVIDER,
        key: { in: ids.map((id) => `${type}:${id}`) },
      },
    });
    const found: { [id: string]: SignalDataTypeMap[T] } = {};
    for (const row of rows) {
      const value = this.open(row.valueEncrypted);
      found[row.key.slice(type.length + 1)] = (
        type === 'app-state-sync-key'
          ? proto.Message.AppStateSyncKeyData.fromObject(value as object)
          : value
      ) as SignalDataTypeMap[T];
    }
    return found;
  }

  private async *listIds(type: string) {
    const rows = await this.prisma.providerCredential.findMany({
      where: { provider: PROVIDER, key: { startsWith: `${type}:` } },
      select: { key: true },
    });
    for (const { key } of rows) yield key.slice(type.length + 1);
  }

  private async read(key: string): Promise<unknown> {
    const row = await this.prisma.providerCredential.findUnique({
      where: { provider_key: { provider: PROVIDER, key } },
    });
    return row ? this.open(row.valueEncrypted) : null;
  }

  private open(encrypted: string): unknown {
    return JSON.parse(this.crypto.decrypt(encrypted), BufferJSON.reviver);
  }

  /** All rows or none: a half-saved set can no longer decrypt messages. */
  private write(rows: Row[]): Promise<void> {
    const removed = rows.filter((row) => !row.value).map((row) => row.key);
    const kept = rows.filter((row) => row.value);
    const values = kept.map((row) =>
      this.crypto.encrypt(JSON.stringify(row.value, BufferJSON.replacer)),
    );
    const result = this.writing.then(async () => {
      await this.prisma.$transaction([
        this.prisma.providerCredential.deleteMany({
          where: { provider: PROVIDER, key: { in: removed } },
        }),
        this.prisma.$executeRaw`
          INSERT INTO "ProviderCredential" (provider, key, "valueEncrypted", "updatedAt")
          SELECT ${PROVIDER}, row.key, row.value, now()
          FROM unnest(${kept.map((row) => row.key)}::text[], ${values}::text[]) AS row(key, value)
          ON CONFLICT (provider, key)
          DO UPDATE SET "valueEncrypted" = EXCLUDED."valueEncrypted", "updatedAt" = now()`,
      ]);
    });
    this.writing = result.catch(() => undefined);
    return result;
  }
}
