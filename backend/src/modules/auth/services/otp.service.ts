import { randomUUID } from 'node:crypto';
import type {
  Language,
  OtpChallengeResponse,
  otpRequestSchema,
  otpVerifySchema,
} from '@hackfusion/shared';
import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  Logger,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import type { z } from 'zod';
import { CryptoService } from '../../../common/crypto.service.js';
import { ENV } from '../../../config/config.module.js';
import type { Env } from '../../../config/env.js';
import {
  OTP_MAX_ATTEMPTS,
  OTP_MAX_PER_WINDOW,
  OTP_RESEND_COOLDOWN_MS,
  OTP_TTL_MS,
  OTP_WINDOW_MS,
} from '../../../constants/auth.js';
import { otpSms } from '../../../constants/notifications/auth-messages.js';
import type {
  OtpPurpose,
  Prisma,
  User,
} from '../../../generated/prisma/client.js';
import { SmsSender } from '../../../integrations/sms/sms.sender.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { type NewSession, SessionsService } from './sessions.service.js';

@Injectable()
export class OtpService {
  private readonly logger = new Logger(OtpService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: CryptoService,
    private readonly sessions: SessionsService,
    private readonly sms: SmsSender,
    @Inject(ENV) private readonly env: Env,
  ) {}

  /** Behaves the same whether or not the phone has an account. */
  async request(
    { phone, language }: z.output<typeof otpRequestSchema>,
    purpose: OtpPurpose = 'SIGN_IN',
  ): Promise<OtpChallengeResponse> {
    if (!this.env.OTP_ALLOWED_PREFIXES.some((p) => phone.startsWith(p))) {
      throw new BadRequestException('This country code is not supported');
    }
    const code = this.crypto.randomOtp();
    const challenge = await this.createChallenge(phone, code, purpose);
    await this.deliver(challenge.id, phone, language, code);
    return {
      challengeId: challenge.id,
      expiresAt: challenge.expiresAt.toISOString(),
    };
  }

  /** Also gives the citizen any conversation they started as a guest on this device. */
  verify(
    input: z.output<typeof otpVerifySchema>,
    guestTokenHash: string | null,
  ): Promise<{ user: User; session: NewSession }> {
    return this.redeem(input, 'SIGN_IN', async (tx, user) => {
      if (guestTokenHash) await claim(tx, { guestTokenHash }, user);
      return { user, session: await this.sessions.create(user, tx) };
    });
  }

  /** For a caller or a WhatsApp chat. Gives them this conversation, and no session. */
  verifyConversation(
    input: z.output<typeof otpVerifySchema>,
    purpose: Exclude<OtpPurpose, 'SIGN_IN'>,
    conversationId: string,
  ): Promise<User> {
    return this.redeem(input, purpose, async (tx, user) => {
      await claim(tx, { id: conversationId }, user);
      return user;
    });
  }

  private async redeem<T>(
    { challengeId, phone, code, language }: z.output<typeof otpVerifySchema>,
    purpose: OtpPurpose,
    accept: (tx: Prisma.TransactionClient, user: User) => Promise<T>,
  ): Promise<T> {
    const invalid = () =>
      new UnauthorizedException('The code is wrong or has expired');
    const active = {
      id: challengeId,
      phoneHash: this.crypto.keyedHash('phone', phone),
      purpose,
      consumedAt: null,
      invalidatedAt: null,
      expiresAt: { gt: new Date() },
    };

    // Count the guess before checking it, so parallel guesses cannot pass the limit.
    const counted = await this.prisma.otpChallenge.updateMany({
      where: { ...active, attempts: { lt: OTP_MAX_ATTEMPTS } },
      data: { attempts: { increment: 1 } },
    });
    if (counted.count === 0) throw invalid();

    const { codeHash } = await this.prisma.otpChallenge.findUniqueOrThrow({
      where: { id: challengeId },
      select: { codeHash: true },
    });
    if (!this.crypto.equal(codeHash, this.hashCode(challengeId, code))) {
      throw invalid();
    }

    return this.prisma.$transaction(async (tx) => {
      const consumed = await tx.otpChallenge.updateMany({
        where: active,
        data: { consumedAt: new Date() },
      });
      if (consumed.count === 0) throw invalid();

      const user = await tx.user.upsert({
        where: { phone },
        create: { phone, language, phoneVerifiedAt: new Date() },
        update: {},
      });
      // A code must never open a staff account, even if its phone number is on record.
      if (user.role !== 'CITIZEN' || user.disabledAt) throw invalid();
      if (!user.phoneVerifiedAt) {
        await tx.user.update({
          where: { id: user.id },
          data: { phoneVerifiedAt: new Date() },
        });
      }
      return accept(tx, user);
    });
  }

  private createChallenge(phone: string, code: string, purpose: OtpPurpose) {
    const phoneHash = this.crypto.keyedHash('phone', phone);
    return this.prisma.$transaction(async (tx) => {
      // Serialize requests for one phone so parallel calls cannot pass the send limits.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${phoneHash}, 0))`;
      const now = Date.now();
      const recent = await tx.otpChallenge.findMany({
        where: { phoneHash, createdAt: { gt: new Date(now - OTP_WINDOW_MS) } },
        orderBy: { createdAt: 'desc' },
        select: { createdAt: true },
      });
      const latest = recent[0]?.createdAt.getTime() ?? 0;
      if (
        recent.length >= OTP_MAX_PER_WINDOW ||
        now - latest < OTP_RESEND_COOLDOWN_MS
      ) {
        throw new HttpException(
          'Too many codes requested. Try again later.',
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }

      await tx.otpChallenge.updateMany({
        where: { phoneHash, consumedAt: null, invalidatedAt: null },
        data: { invalidatedAt: new Date(now) },
      });
      const id = randomUUID();
      return tx.otpChallenge.create({
        data: {
          id,
          phoneHash,
          purpose,
          codeHash: this.hashCode(id, code),
          createdAt: new Date(now),
          expiresAt: new Date(now + OTP_TTL_MS),
        },
      });
    });
  }

  private async deliver(
    challengeId: string,
    phone: string,
    language: Language,
    code: string,
  ) {
    try {
      await this.sms.send({ to: phone, body: otpSms(language, code) });
    } catch (error) {
      this.logger.error(`Sign-in code not sent: ${String(error)}`);
      await this.prisma.otpChallenge.update({
        where: { id: challengeId },
        data: { invalidatedAt: new Date() },
      });
      throw new ServiceUnavailableException(
        'The code could not be sent. Try again shortly.',
      );
    }
  }

  private hashCode(challengeId: string, code: string) {
    return this.crypto.keyedHash('otp', `${challengeId}:${code}`);
  }
}

const claim = (
  tx: Prisma.TransactionClient,
  which: { guestTokenHash: string } | { id: string },
  user: User,
) =>
  tx.conversation.updateMany({
    where: { ...which, citizenId: null },
    data: { citizenId: user.id, guestTokenHash: null },
  });
