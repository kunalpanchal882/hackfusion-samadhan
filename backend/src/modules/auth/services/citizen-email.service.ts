import type { confirmEmailSchema } from '@hackfusion/shared';
import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { z } from 'zod';
import { CryptoService } from '../../../common/crypto.service.js';
import { isPrismaError } from '../../../common/errors.js';
import { ENV } from '../../../config/config.module.js';
import type { Env } from '../../../config/env.js';
import { OTP_MAX_PER_WINDOW, OTP_WINDOW_MS } from '../../../constants/auth.js';
import { confirmEmail } from '../../../constants/notifications/auth-messages.js';
import { EMAIL_CONFIRMATION_TTL_MS } from '../../../constants/notifications/delivery.js';
import { EmailSender } from '../../../integrations/email/email.sender.js';
import { PrismaService } from '../../../prisma/prisma.service.js';

/** A citizen's optional email for updates. It is saved only after the owner confirms it. */
@Injectable()
export class CitizenEmailService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: CryptoService,
    private readonly sender: EmailSender,
    @Inject(ENV) private readonly env: Env,
  ) {}

  /** Replies the same way for an address that another account uses. */
  async request(userId: string, email: string): Promise<void> {
    const recent = await this.prisma.authToken.count({
      where: {
        userId,
        purpose: 'VERIFY_EMAIL',
        createdAt: { gt: new Date(Date.now() - OTP_WINDOW_MS) },
      },
    });
    if (recent >= OTP_MAX_PER_WINDOW) {
      throw new HttpException(
        'Too many emails requested. Try again later.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    const { language } = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { language: true },
    });
    const token = this.crypto.randomToken();
    await this.prisma.authToken.create({
      data: {
        userId,
        purpose: 'VERIFY_EMAIL',
        tokenHash: this.crypto.hashToken(token),
        destinationHash: this.crypto.keyedHash('email', email),
        expiresAt: new Date(Date.now() + EMAIL_CONFIRMATION_TTL_MS),
      },
    });
    const link = new URL('/confirm-email', this.env.FRONTEND_URL);
    // A fragment stays in the browser, so neither value reaches server logs.
    link.hash = new URLSearchParams({ token, email }).toString();
    try {
      await this.sender.send({
        to: email,
        ...confirmEmail(language, link.href),
      });
    } catch {
      throw new ServiceUnavailableException(
        'The email could not be sent. Try again shortly.',
      );
    }
  }

  async confirm({ token, email }: z.output<typeof confirmEmailSchema>) {
    const now = new Date();
    try {
      await this.prisma.$transaction(async (tx) => {
        const where = {
          tokenHash: this.crypto.hashToken(token),
          destinationHash: this.crypto.keyedHash('email', email),
          purpose: 'VERIFY_EMAIL' as const,
          usedAt: null,
          expiresAt: { gt: now },
          user: { role: 'CITIZEN' as const, disabledAt: null },
        };
        const found = await tx.authToken.findFirst({ where });
        const used = await tx.authToken.updateMany({
          where,
          data: { usedAt: now },
        });
        if (!found || used.count === 0) {
          throw new BadRequestException('This link is invalid or has expired');
        }
        await tx.user.update({
          where: { id: found.userId },
          data: { email, emailVerifiedAt: now },
        });
      });
    } catch (error) {
      // Only someone who can read this mailbox gets here, so this reveals nothing to others.
      if (isPrismaError(error, 'P2002')) {
        throw new ConflictException('Another account uses this email');
      }
      throw error;
    }
  }
}
