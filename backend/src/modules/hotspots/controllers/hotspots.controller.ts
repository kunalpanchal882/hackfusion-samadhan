import {
  checkHotspotSchema,
  decideHotspotSchema,
  listHotspotsSchema,
} from '@hackfusion/shared';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import type { z } from 'zod';
import {
  type Actor,
  CurrentActor,
  Roles,
} from '../../auth/decorators/actor.js';
import { HotspotScanService } from '../services/hotspot-scan.service.js';
import { HotspotsService } from '../services/hotspots.service.js';

@Roles('OFFICER', 'SUPERVISOR', 'SENIOR_OFFICER')
@Controller('hotspots')
export class HotspotsController {
  constructor(
    private readonly hotspots: HotspotsService,
    private readonly scanner: HotspotScanService,
  ) {}

  @Get()
  list(
    @Query({ schema: listHotspotsSchema })
    query: z.output<typeof listHotspotsSchema>,
  ) {
    return this.hotspots.list(query);
  }

  /** Shows how the reports of one place were counted, and why it is or is not recurring. */
  @Get('check')
  check(
    @Query({ schema: checkHotspotSchema })
    query: z.output<typeof checkHotspotSchema>,
  ) {
    return this.hotspots.check(query);
  }

  /** Also runs every night. */
  @Roles('SENIOR_OFFICER', 'ADMIN')
  @HttpCode(200)
  @Post('scan')
  scan() {
    return this.scanner.run();
  }

  @Roles('SUPERVISOR', 'SENIOR_OFFICER')
  @HttpCode(200)
  @Post(':id/decide')
  decide(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body({ schema: decideHotspotSchema })
    body: z.output<typeof decideHotspotSchema>,
  ) {
    return this.hotspots.decide(actor, id, body);
  }
}
