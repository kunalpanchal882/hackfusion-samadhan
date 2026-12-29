import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buffer } from 'node:stream/consumers';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { parseEnv } from '../../config/env.js';
import { FileStorage } from './file-storage.js';

const base = { DATABASE_URL: 'postgres://test', AUTH_SECRET: 'x'.repeat(32) };
const r2 = {
  ...base,
  STORAGE_DRIVER: 'r2',
  R2_ACCOUNT_ID: 'account',
  R2_BUCKET: 'evidence',
  R2_ACCESS_KEY_ID: 'key-id',
  R2_SECRET_ACCESS_KEY: 'key-secret',
};

afterEach(() => vi.unstubAllGlobals());

describe('FileStorage', () => {
  it('saves, reads and removes a file in the local folder', async () => {
    const folder = await mkdtemp(join(tmpdir(), 'samadhan-storage-'));
    const storage = new FileStorage(parseEnv({ ...base, UPLOAD_DIR: folder }));
    try {
      const key = await storage.save(Buffer.from('photo'));
      expect((await buffer(await storage.read(key))).toString()).toBe('photo');
      await storage.remove(key);
      await expect(storage.read(key)).rejects.toThrow();
    } finally {
      await rm(folder, { recursive: true });
    }
  });

  it('sends a signed upload to the R2 bucket', async () => {
    const fetched = vi.fn(
      async (_url: string | URL, _init?: RequestInit) =>
        new Response(null, { status: 200, headers: { etag: '"1"' } }),
    );
    vi.stubGlobal('fetch', fetched);
    const key = await new FileStorage(parseEnv(r2)).save(Buffer.from('photo'));

    const [url, init] = fetched.mock.calls[0] ?? [];
    expect(url?.toString()).toContain('account.r2.cloudflarestorage.com');
    expect(url?.toString()).toContain('evidence');
    expect(url?.toString()).toContain(key);
    expect(init?.method).toBe('PUT');
    expect(new Headers(init?.headers).get('authorization')).toContain('key-id');
  });

  it('names the missing R2 variables at startup', () => {
    expect(() => parseEnv({ ...base, STORAGE_DRIVER: 'r2' })).toThrow(
      /R2_ACCOUNT_ID[\s\S]*R2_BUCKET/,
    );
  });
});
