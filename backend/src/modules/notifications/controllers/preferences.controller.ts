import { setPreferenceSchema } from '@hackfusion/shared';
import { Body, Controller, Get, Put } from '@nestjs/common';
import type { z } from 'zod';
import {
  type Actor,
  CurrentActor,
  Roles,
} from '../../auth/decorators/actor.js';
import { PreferencesService } from '../services/preferences.service.js';

@Roles('CITIZEN')
@Controller('notification-preferences')
export class PreferencesController {
  constructor(private readonly preferences: PreferencesService) {}

  @Get()
  list(@CurrentActor() actor: Actor) {
    return this.preferences.list(actor.userId);
  }

  @Put()
  set(
    @CurrentActor() actor: Actor,
    @Body({ schema: setPreferenceSchema })
    body: z.output<typeof setPreferenceSchema>,
  ) {
    return this.preferences.set(actor.userId, body);
  }
}
