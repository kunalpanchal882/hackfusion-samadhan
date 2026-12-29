import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { Actor, RequestWithActor } from '../../auth/decorators/actor.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import { caseScope } from '../../case-core/case-access.js';

/** A signed-in person, or a guest who holds the cookie for one unclaimed conversation. */
export type Viewer =
  | { actor: Actor; guestTokenHash?: undefined }
  | { actor?: undefined; guestTokenHash: string | null };

/** Use only on routes marked `@AllowGuest()`. */
export const CurrentViewer = createParamDecorator(
  (_: unknown, context: ExecutionContext): Viewer => {
    const request = context.switchToHttp().getRequest<RequestWithActor>();
    return request.actor
      ? { actor: request.actor }
      : { guestTokenHash: request.guestTokenHash ?? null };
  },
);

export function conversationScope(
  viewer: Viewer,
): Prisma.ConversationWhereInput {
  if (viewer.actor) return { citizenId: viewer.actor.userId };
  // Without a guest cookie nothing matches. `null` would match every claimed conversation.
  if (!viewer.guestTokenHash) return { id: { in: [] } };
  return { guestTokenHash: viewer.guestTokenHash, citizenId: null };
}

export const visibleCases = (viewer: Viewer): Prisma.GrievanceWhereInput =>
  viewer.actor
    ? caseScope(viewer.actor)
    : { identity: { conversation: conversationScope(viewer) } };

export const isStaff = (viewer: Viewer) =>
  viewer.actor !== undefined && viewer.actor.role !== 'CITIZEN';
