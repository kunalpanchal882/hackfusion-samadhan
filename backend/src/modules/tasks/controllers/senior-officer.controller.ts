import { Controller, Get } from '@nestjs/common';
import {
  type Actor,
  CurrentActor,
  Roles,
} from '../../auth/decorators/actor.js';
import { SeniorOverviewService } from '../services/senior-overview.service.js';

@Controller()
export class SeniorOfficerController {
  constructor(private readonly overview: SeniorOverviewService) {}

  @Roles('SENIOR_OFFICER')
  @Get('senior-officer/overview')
  seniorOverview(@CurrentActor() actor: Actor) {
    return this.overview.get(actor);
  }
}
