import { listAgentRunsSchema, listAuditSchema } from '@hackfusion/shared';
import { Controller, Get, Query } from '@nestjs/common';
import type { z } from 'zod';
import { Roles } from '../../auth/decorators/actor.js';
import { OversightService } from '../services/oversight.service.js';

@Roles('ADMIN')
@Controller('admin')
export class OversightController {
  constructor(private readonly oversight: OversightService) {}

  @Get('audit')
  audit(
    @Query({ schema: listAuditSchema }) query: z.output<typeof listAuditSchema>,
  ) {
    return this.oversight.audit(query);
  }

  @Get('agent-runs')
  agentRuns(
    @Query({ schema: listAgentRunsSchema })
    query: z.output<typeof listAgentRunsSchema>,
  ) {
    return this.oversight.agentRuns(query);
  }

  @Get('integrations')
  integrations() {
    return this.oversight.integrations();
  }
}
