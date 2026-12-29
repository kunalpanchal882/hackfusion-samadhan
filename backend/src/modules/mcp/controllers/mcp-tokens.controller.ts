import { Controller, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { AUTH_THROTTLE } from '../../../constants/auth.js';
import {
  type Actor,
  CurrentActor,
  Roles,
} from '../../auth/decorators/actor.js';
import { McpTokensService } from '../services/mcp-tokens.service.js';

@Controller('mcp-tokens')
export class McpTokensController {
  constructor(private readonly tokens: McpTokensService) {}

  /** Admins get none. Their work is configuration, not cases. */
  @Roles('CITIZEN', 'OFFICER', 'SUPERVISOR', 'SENIOR_OFFICER')
  @Throttle(AUTH_THROTTLE)
  @Post()
  issue(@CurrentActor() actor: Actor) {
    return this.tokens.issue(actor);
  }
}
