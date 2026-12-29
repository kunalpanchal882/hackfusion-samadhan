import type { UserRole } from '@hackfusion/shared';
import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ENV } from '../../../config/config.module.js';
import type { Env } from '../../../config/env.js';
import {
  ALLOWS_GUEST,
  IS_PUBLIC,
  type RequestWithActor,
  ROLES,
} from '../decorators/actor.js';
import { SessionsService } from '../services/sessions.service.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly sessions: SessionsService,
    @Inject(ENV) private readonly env: Env,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // MCP checks its own token and scopes before a tool runs. See modules/mcp.
    if (context.getType<string>() === 'mcp') return true;
    const request = context.switchToHttp().getRequest<RequestWithActor>();
    const targets = [context.getHandler(), context.getClass()];

    // Browsers always send Origin on cross-site writes. Webhook callers send none.
    const { origin } = request.headers;
    if (
      !SAFE_METHODS.has(request.method) &&
      origin &&
      origin !== new URL(this.env.FRONTEND_URL).origin
    ) {
      throw new ForbiddenException('Origin not allowed');
    }

    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, targets)) {
      return true;
    }

    const actor = await this.sessions.resolve(request);
    if (!actor) {
      if (this.reflector.getAllAndOverride<boolean>(ALLOWS_GUEST, targets)) {
        request.guestTokenHash = this.sessions.guestTokenHash(request);
        return true;
      }
      throw new UnauthorizedException('Sign in to continue');
    }
    request.actor = actor;

    const roles = this.reflector.getAllAndOverride<UserRole[]>(ROLES, targets);
    if (roles && !roles.includes(actor.role)) {
      throw new ForbiddenException('Your role does not allow this');
    }
    return true;
  }
}
