import { Inject, Injectable } from '@nestjs/common';
import type { CookieOptions, Request, Response } from 'express';
import { CryptoService } from '../../../common/crypto.service.js';
import { ENV } from '../../../config/config.module.js';
import type { Env } from '../../../config/env.js';
import {
  CITIZEN_SESSION_MS,
  GUEST_COOKIE,
  SESSION_COOKIE,
  STAFF_SESSION_MS,
} from '../../../constants/auth.js';
import type { Prisma, User } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Actor } from '../decorators/actor.js';

export interface NewSession {
  token: string;
  expiresAt: Date;
}

@Injectable()
export class SessionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: CryptoService,
    @Inject(ENV) private readonly env: Env,
  ) {}

  async create(
    user: Pick<User, 'id' | 'role'>,
    db: Prisma.TransactionClient = this.prisma,
  ): Promise<NewSession> {
    const token = this.crypto.randomToken();
    const lifetime =
      user.role === 'CITIZEN' ? CITIZEN_SESSION_MS : STAFF_SESSION_MS;
    const expiresAt = new Date(Date.now() + lifetime);
    await db.session.create({
      data: {
        userId: user.id,
        tokenHash: this.crypto.hashToken(token),
        expiresAt,
      },
    });
    return { token, expiresAt };
  }

  async resolve(request: Request): Promise<Actor | null> {
    const token = readCookie(request, SESSION_COOKIE);
    return token
      ? this.find({ tokenHash: this.crypto.hashToken(token) })
      : null;
  }

  /** For a token that was issued from this session. Ends with the session. */
  resolveById(sessionId: string): Promise<Actor | null> {
    return this.find({ id: sessionId });
  }

  /** Reads role and department fresh each time, so access changes apply at once. */
  private async find(
    which: { tokenHash: string } | { id: string },
  ): Promise<Actor | null> {
    const session = await this.prisma.session.findFirst({
      where: {
        ...which,
        revokedAt: null,
        expiresAt: { gt: new Date() },
        user: { disabledAt: null },
      },
      select: {
        id: true,
        user: { select: { id: true, role: true, departmentId: true } },
      },
    });
    return (
      session && {
        sessionId: session.id,
        userId: session.user.id,
        role: session.user.role,
        departmentId: session.user.departmentId,
      }
    );
  }

  async isActive(sessionId: string): Promise<boolean> {
    const active = await this.prisma.session.count({
      where: {
        id: sessionId,
        revokedAt: null,
        expiresAt: { gt: new Date() },
        user: { disabledAt: null },
      },
    });
    return active > 0;
  }

  async revoke(sessionId: string) {
    await this.prisma.session.updateMany({
      where: { id: sessionId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async revokeAll(userId: string, db: Prisma.TransactionClient = this.prisma) {
    await db.session.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  setCookie(response: Response, { token, expiresAt }: NewSession) {
    response.cookie(SESSION_COOKIE, token, {
      ...this.cookieOptions(),
      expires: expiresAt,
    });
  }

  clearCookie(response: Response) {
    response.clearCookie(SESSION_COOKIE, this.cookieOptions());
  }

  guestTokenHash(request: Request): string | null {
    const token = readCookie(request, GUEST_COOKIE);
    return token ? this.crypto.hashToken(token) : null;
  }

  setGuestCookie(response: Response, token: string) {
    response.cookie(GUEST_COOKIE, token, {
      ...this.cookieOptions(),
      maxAge: CITIZEN_SESSION_MS,
    });
  }

  clearGuestCookie(response: Response) {
    response.clearCookie(GUEST_COOKIE, this.cookieOptions());
  }

  private cookieOptions(): CookieOptions {
    return {
      httpOnly: true,
      sameSite: 'lax',
      secure: this.env.NODE_ENV === 'production',
      path: '/',
    };
  }
}

function readCookie(request: Request, name: string): string | null {
  for (const part of request.headers.cookie?.split(';') ?? []) {
    const separator = part.indexOf('=');
    if (part.slice(0, separator).trim() === name) {
      return part.slice(separator + 1).trim();
    }
  }
  return null;
}
