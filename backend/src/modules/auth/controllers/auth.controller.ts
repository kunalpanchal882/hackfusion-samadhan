import {
  forgotPasswordSchema,
  type OtpChallengeResponse,
  otpRequestSchema,
  otpVerifySchema,
  resetPasswordSchema,
  staffLoginSchema,
  updateProfileSchema,
  type User,
} from '@hackfusion/shared';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  Patch,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import type { z } from 'zod';
import { AUTH_THROTTLE } from '../../../constants/auth.js';
import { type Actor, CurrentActor, Public } from '../decorators/actor.js';
import { OtpService } from '../services/otp.service.js';
import { ProfileService } from '../services/profile.service.js';
import { SessionsService } from '../services/sessions.service.js';
import { StaffAuthService } from '../services/staff-auth.service.js';
import { toUser } from '../mappers/user.mapper.js';

@Controller()
export class AuthController {
  constructor(
    private readonly otp: OtpService,
    private readonly staff: StaffAuthService,
    private readonly sessions: SessionsService,
    private readonly profile: ProfileService,
  ) {}

  @Public()
  @Throttle(AUTH_THROTTLE)
  @HttpCode(200)
  @Post('auth/otp/request')
  requestOtp(
    @Body({ schema: otpRequestSchema }) body: z.output<typeof otpRequestSchema>,
  ): Promise<OtpChallengeResponse> {
    return this.otp.request(body);
  }

  @Public()
  @Throttle(AUTH_THROTTLE)
  @HttpCode(200)
  @Post('auth/otp/verify')
  async verifyOtp(
    @Body({ schema: otpVerifySchema }) body: z.output<typeof otpVerifySchema>,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<User> {
    const { user, session } = await this.otp.verify(
      body,
      this.sessions.guestTokenHash(request),
    );
    this.sessions.setCookie(response, session);
    this.sessions.clearGuestCookie(response);
    return toUser(user);
  }

  @Public()
  @Throttle(AUTH_THROTTLE)
  @HttpCode(200)
  @Post('auth/staff/login')
  async staffLogin(
    @Body({ schema: staffLoginSchema }) body: z.output<typeof staffLoginSchema>,
    @Res({ passthrough: true }) response: Response,
  ): Promise<User> {
    const { user, session } = await this.staff.login(body);
    this.sessions.setCookie(response, session);
    return toUser(user);
  }

  @Public()
  @Throttle(AUTH_THROTTLE)
  @HttpCode(202)
  @Post('auth/password/forgot')
  forgotPassword(
    @Body({ schema: forgotPasswordSchema })
    { email }: z.output<typeof forgotPasswordSchema>,
  ): void {
    this.staff.requestReset(email);
  }

  @Public()
  @Throttle(AUTH_THROTTLE)
  @HttpCode(204)
  @Post('auth/password/reset')
  resetPassword(
    @Body({ schema: resetPasswordSchema })
    body: z.output<typeof resetPasswordSchema>,
  ): Promise<void> {
    return this.staff.resetPassword(body);
  }

  @HttpCode(204)
  @Post('auth/logout')
  async logout(
    @CurrentActor() actor: Actor,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    await this.sessions.revoke(actor.sessionId);
    this.sessions.clearCookie(response);
  }

  @Get('auth/me')
  me(@CurrentActor() actor: Actor): Promise<User> {
    return this.profile.get(actor.userId);
  }

  @Patch('me')
  updateProfile(
    @CurrentActor() actor: Actor,
    @Body({ schema: updateProfileSchema })
    body: z.output<typeof updateProfileSchema>,
  ): Promise<User> {
    return this.profile.update(actor.userId, body);
  }
}
