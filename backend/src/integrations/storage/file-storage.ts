import { randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import type { Readable } from 'node:stream';
import { Inject, Injectable } from '@nestjs/common';
import { ENV } from '../../config/config.module.js';
import type { Env } from '../../config/env.js';

/** Private files on local disk. Nothing here is served directly. Callers check access first. */
@Injectable()
export class FileStorage {
  private readonly root: string;

  constructor(@Inject(ENV) env: Env) {
    this.root = resolve(env.UPLOAD_DIR);
  }

  async save(content: Buffer): Promise<string> {
    const key = randomUUID();
    await mkdir(this.root, { recursive: true });
    await writeFile(join(this.root, key), content, { flag: 'wx' });
    return key;
  }

  /** Keys come from the database, never from a request. */
  read(key: string): Readable {
    return createReadStream(join(this.root, key));
  }

  async remove(key: string) {
    await unlink(join(this.root, key));
  }
}
