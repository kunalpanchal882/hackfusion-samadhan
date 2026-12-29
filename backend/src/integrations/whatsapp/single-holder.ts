import { Client } from 'pg';

/** Any fixed number. It names this lock in Postgres. */
const LOCK_ID = 7_262_326;

/**
 * Makes sure only one server uses the WhatsApp number. Two at once disconnect each other and can
 * damage the session. Postgres frees the lock by itself if this server dies.
 */
export class SingleHolder {
  private client: Client | null = null;

  constructor(private readonly databaseUrl: string) {}

  async take(): Promise<boolean> {
    if (this.client) return true;
    const client = new Client({ connectionString: this.databaseUrl });
    client.on('error', () => {
      this.client = null;
    });
    await client.connect();
    const { rows } = await client.query<{ taken: boolean }>(
      'SELECT pg_try_advisory_lock($1) AS taken',
      [LOCK_ID],
    );
    if (!rows[0]?.taken) {
      await client.end();
      return false;
    }
    this.client = client;
    return true;
  }

  async release() {
    const { client } = this;
    this.client = null;
    await client?.end();
  }
}
