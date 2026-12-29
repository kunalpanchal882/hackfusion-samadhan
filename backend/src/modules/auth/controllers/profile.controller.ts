import {
  confirmEmailSchema,
  requestEmailSchema,
  updateProfileSchema,
  type User,
} from '@hackfusion/shared';
import { Body, Controller, Get, HttpCode, Patch, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { z } from 'zod';
import { AUTH_THROTTLE } from '../../../constants/auth.js';
import {
  type Actor,
  CurrentActor,
  Public,
  Roles,
} from '../decorators/actor.js';
import { CitizenEmailService } from '../services/citizen-email.service.js';
import { ProfileService } from '../services/profile.service.js';

@Controller()
export class ProfileController {
  constructor(
    private readonly profile: ProfileService,
    private readonly email: CitizenEmailService,
  ) {}

  @Get('auth/me')
  me(@CurrentActor() actor: Actor): Promise<User> {
    return this.profile.get(actor.userId);
  }

  @Patch('me')
  update(
    @CurrentActor() actor: Actor,
    @Body({ schema: updateProfileSchema })
    body: z.output<typeof updateProfileSchema>,
  ): Promise<User> {
    return this.profile.update(actor.userId, body);
  }

  @Roles('CITIZEN')
  @Throttle(AUTH_THROTTLE)
  @HttpCode(202)
  @Post('me/email')
  requestEmail(
    @CurrentActor() actor: Actor,
    @Body({ schema: requestEmailSchema })
    { email }: z.output<typeof requestEmailSchema>,
  ): Promise<void> {
    return this.email.request(actor.userId, email);
  }

  /** Public, because the link may open on another device. */
  @Public()
  @Throttle(AUTH_THROTTLE)
  @HttpCode(204)
  @Post('me/email/confirm')
  confirmEmail(
    @Body({ schema: confirmEmailSchema })
    body: z.output<typeof confirmEmailSchema>,
  ): Promise<void> {
    return this.email.confirm(body);
  }
}
