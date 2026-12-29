import { randomUUID } from 'node:crypto';
import type { Readable } from 'node:stream';
import { Inject, Injectable } from '@nestjs/common';
import { LocalDisk, S3Disk, type StorageDisk } from '@nestjs/storage';
import { ENV } from '../../config/config.module.js';
import type { Env } from '../../config/env.js';

/**
 * Private files, in a local folder or in Cloudflare R2. Nothing here is served directly:
 * callers check access first and then stream the file, so the bucket needs no public access.
 */
@Injectable()
export class FileStorage {
  private readonly disk: StorageDisk;

  constructor(@Inject(ENV) env: Env) {
    this.disk =
      env.STORAGE_DRIVER === 'r2'
        ? r2Disk(env)
        : new LocalDisk({ root: env.UPLOAD_DIR });
  }

  async save(content: Buffer): Promise<string> {
    const key = randomUUID();
    await this.disk.put(key, content);
    return key;
  }

  /** Keys come from the database, never from a request. */
  async read(key: string): Promise<Readable> {
    return (await this.disk.get(key)).body;
  }

  async remove(key: string) {
    await this.disk.delete(key);
  }
}

/** R2 speaks the S3 protocol. The environment check makes sure the keys are there. */
function r2Disk(env: Env): StorageDisk {
  return new S3Disk({
    endpoint: `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    region: 'auto',
    bucket: env.R2_BUCKET ?? '',
    credentials: {
      accessKeyId: env.R2_ACCESS_KEY_ID ?? '',
      secretAccessKey: env.R2_SECRET_ACCESS_KEY ?? '',
    },
  });
}
