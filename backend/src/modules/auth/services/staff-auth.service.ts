import type { resetPasswordSchema, staffLoginSchema } from '@hackfusion/shared';
import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import type { z } from 'zod';
import { CryptoService } from '../../../common/crypto.service.js';
import { ENV } from '../../../config/config.module.js';
import type { Env } from '../../../config/env.js';
import {
  PASSWORD_RESET_TTL_MS,
  STAFF_INVITE_TTL_MS,
} from '../../../constants/auth.js';
import {
  passwordResetEmail,
  staffInviteEmail,
} from '../../../constants/notifications/auth-messages.js';
import type { User } from '../../../generated/prisma/client.js';
import { EmailSender } from '../../../integrations/email/email.sender.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { type NewSession, SessionsService } from './sessions.service.js';

@Injectable()
export class StaffAuthService {
  private readonly logger = new Logger(StaffAuthService.name);
  /** Checked when there is no account, so response time does not reveal which emails exist. */
  private readonly decoyHash: Promise<string>;

  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: CryptoService,
    private readonly sessions: SessionsService,
    private readonly email: EmailSender,
    @Inject(ENV) private readonly env: Env,
  ) {
    this.decoyHash = this.crypto.hashPassword(this.crypto.randomToken());
  }

  async login({ email, password }: z.output<typeof staffLoginSchema>): Promise<{
    user: User;
    session: NewSession;
  }> {
    const user = await this.findActiveStaff(email);
    const matches = await this.crypto.verifyPassword(
      password,
      user?.passwordHash ?? (await this.decoyHash),
    );
    if (!user?.passwordHash || !matches) {
      throw new UnauthorizedException('Wrong email or password');
    }
    return { user, session: await this.sessions.create(user) };
  }

  /** Returns before the email is sent, so neither the reply nor its timing reveals an account. */
  requestReset(email: string): void {
    void this.findActiveStaff(email)
      .then((user) => user && this.sendPasswordLink(user, 'reset'))
      .catch((error: unknown) =>
        this.logger.error(`Password reset email not sent: ${String(error)}`),
      );
  }

  async sendPasswordLink(
    user: Pick<User, 'id' | 'email'>,
    kind: 'reset' | 'invite',
  ) {
    if (!user.email) throw new Error('A staff account needs an email');
    const token = this.crypto.randomToken();
    const lifetime =
      kind === 'invite' ? STAFF_INVITE_TTL_MS : PASSWORD_RESET_TTL_MS;
    await this.prisma.authToken.create({
      data: {
        userId: user.id,
        purpose: 'RESET_PASSWORD',
        tokenHash: this.crypto.hashToken(token),
        destinationHash: this.crypto.keyedHash('email', user.email),
        expiresAt: new Date(Date.now() + lifetime),
      },
    });
    const link = new URL('/staff/reset-password', this.env.FRONTEND_URL);
    // A fragment stays in the browser, so the token does not reach server or proxy logs.
    link.hash = new URLSearchParams({ token }).toString();
    const content =
      kind === 'invite'
        ? staffInviteEmail(link.href)
        : passwordResetEmail(link.href);
    await this.email.send({ to: user.email, ...content });
  }

  async resetPassword({
    token,
    password,
  }: z.output<typeof resetPasswordSchema>) {
    const invalid = () =>
      new BadRequestException('This link is invalid or has expired');
    const tokenHash = this.crypto.hashToken(token);
    const usable = {
      tokenHash,
      purpose: 'RESET_PASSWORD' as const,
      usedAt: null,
      expiresAt: { gt: new Date() },
    };
    // Check before hashing, so invalid links cannot be used to burn CPU.
    const found = await this.prisma.authToken.findFirst({
      where: usable,
      include: { user: true },
    });
    if (
      !found?.user.email ||
      found.user.role === 'CITIZEN' ||
      found.user.disabledAt ||
      found.destinationHash !== this.crypto.keyedHash('email', found.user.email)
    ) {
      throw invalid();
    }
    const passwordHash = await this.crypto.hashPassword(password);
    const now = new Date();

    await this.prisma.$transaction(async (tx) => {
      const used = await tx.authToken.updateMany({
        where: usable,
        data: { usedAt: now },
      });
      if (used.count === 0) throw invalid();
      await tx.authToken.updateMany({
        where: {
          userId: found.userId,
          purpose: 'RESET_PASSWORD',
          usedAt: null,
        },
        data: { usedAt: now },
      });
      await tx.user.update({
        where: { id: found.userId },
        data: {
          passwordHash,
          emailVerifiedAt: found.user.emailVerifiedAt ?? now,
        },
      });
      await this.sessions.revokeAll(found.userId, tx);
    });
  }

  private findActiveStaff(email: string) {
    return this.prisma.user.findFirst({
      where: { email, disabledAt: null, role: { not: 'CITIZEN' } },
    });
  }
}
