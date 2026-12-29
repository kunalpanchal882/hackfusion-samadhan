import type { UserRole } from '@hackfusion/shared';
import {
  createParamDecorator,
  type ExecutionContext,
  SetMetadata,
} from '@nestjs/common';
import type { Request } from 'express';

/** Who is acting. Services take this instead of trusting IDs or roles from a request body. */
export interface Actor {
  userId: string;
  sessionId: string;
  role: UserRole;
  departmentId: string | null;
}

export type RequestWithActor = Request & {
  actor?: Actor;
  /** Set only on `@AllowGuest()` routes when nobody is signed in. */
  guestTokenHash?: string | null;
};

export const IS_PUBLIC = 'auth:public';
export const ALLOWS_GUEST = 'auth:allows-guest';
export const ROLES = 'auth:roles';

/** Every route needs a session unless it is marked public. */
export const Public = () => SetMetadata(IS_PUBLIC, true);
/** Works with or without a session. The handler must limit guests to their own conversation. */
export const AllowGuest = () => SetMetadata(ALLOWS_GUEST, true);
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES, roles);

export const CurrentActor = createParamDecorator(
  (_: unknown, context: ExecutionContext) =>
    context.switchToHttp().getRequest<RequestWithActor>().actor,
);
