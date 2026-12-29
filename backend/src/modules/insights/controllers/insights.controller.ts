import {
  type MapFilter,
  mapFilterSchema,
  type ReportRange,
  reportRangeSchema,
} from '@hackfusion/shared';
import { Controller, Get, Query } from '@nestjs/common';
import {
  type Actor,
  CurrentActor,
  Roles,
} from '../../auth/decorators/actor.js';
import { MapService } from '../services/map.service.js';
import { ReportsService } from '../services/reports.service.js';

@Controller()
export class InsightsController {
  constructor(
    private readonly map: MapService,
    private readonly reports: ReportsService,
  ) {}

  @Get('map/areas')
  areas(
    @CurrentActor() actor: Actor,
    @Query({ schema: mapFilterSchema }) filter: MapFilter,
  ) {
    return this.map.areas(actor, filter);
  }

  @Roles('SUPERVISOR', 'SENIOR_OFFICER', 'ADMIN')
  @Get('reports/performance')
  performance(
    @CurrentActor() actor: Actor,
    @Query({ schema: reportRangeSchema }) range: ReportRange,
  ) {
    return this.reports.performance(actor, range);
  }

  @Roles('SUPERVISOR', 'SENIOR_OFFICER', 'ADMIN')
  @Get('reports/workload')
  workload(@CurrentActor() actor: Actor) {
    return this.reports.workload(actor);
  }
}
