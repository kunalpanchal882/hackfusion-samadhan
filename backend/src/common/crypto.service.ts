import {
  createHash,
  createHmac,
  randomBytes,
  randomInt,
  scrypt,
  timingSafeEqual,
} from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { ENV } from '../config/config.module.js';
import type { Env } from '../config/env.js';

const SCRYPT = { N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const KEY_LENGTH = 32;

@Injectable()
export class CryptoService {
  constructor(@Inject(ENV) private readonly env: Env) {}

  randomToken(): string {
    return randomBytes(32).toString('base64url');
  }

  randomOtp(): string {
    return randomInt(0, 1_000_000).toString().padStart(6, '0');
  }

  /** For high-entropy tokens only. Use `keyedHash` for phones, emails and codes. */
  hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  /** `purpose` keeps hashes of the same value from matching across uses. */
  keyedHash(purpose: 'phone' | 'email' | 'otp', value: string): string {
    return createHmac('sha256', this.env.AUTH_SECRET)
      .update(`${purpose}:${value}`)
      .digest('hex');
  }

  equal(a: string, b: string): boolean {
    const left = Buffer.from(a);
    const right = Buffer.from(b);
    return left.length === right.length && timingSafeEqual(left, right);
  }

  async hashPassword(password: string): Promise<string> {
    const salt = randomBytes(16);
    const key = await deriveKey(password, salt);
    return `scrypt$${salt.toString('base64')}$${key.toString('base64')}`;
  }

  async verifyPassword(password: string, stored: string): Promise<boolean> {
    const [scheme, salt, key] = stored.split('$');
    if (scheme !== 'scrypt' || !salt || !key) return false;
    const derived = await deriveKey(password, Buffer.from(salt, 'base64'));
    return this.equal(derived.toString('base64'), key);
  }
}

function deriveKey(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(
      password.normalize('NFKC'),
      salt,
      KEY_LENGTH,
      SCRYPT,
      (error, key) => (error ? reject(error) : resolve(key)),
    );
  });
}
