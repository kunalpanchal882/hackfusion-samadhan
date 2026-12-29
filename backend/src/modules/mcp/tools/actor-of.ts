import { UnauthorizedException } from '@nestjs/common';
import type { McpContext } from '@nestjs/mcp';
import type { Actor } from '../../auth/decorators/actor.js';

/** The person the token belongs to. Tools never take a user ID or role as input. */
export function actorOf(context: McpContext): Actor {
  const actor = context.authInfo?.extra?.actor as Actor | undefined;
  if (!actor) throw new UnauthorizedException('Sign in to continue');
  return actor;
}
