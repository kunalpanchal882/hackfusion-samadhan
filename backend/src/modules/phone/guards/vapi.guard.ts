import {
  type CanActivate,
  type ExecutionContext,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { CryptoService } from '../../../common/crypto.service.js';
import { ENV } from '../../../config/config.module.js';
import type { Env } from '../../../config/env.js';
import { CALL_TOKEN_HEADER } from '../../../constants/phone.js';

/**
 * Accepts Vapi only. A new call arrives with the secret from the Vapi dashboard. Everything later
 * carries the token we issued for exactly that call, because Vapi leaves the secret out there.
 */
@Injectable()
export class VapiGuard implements CanActivate {
  constructor(
    private readonly crypto: CryptoService,
    @Inject(ENV) private readonly env: Env,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    if (this.env.VAPI_WEBHOOK_SECRET && this.isKnown(request)) return true;
    throw new UnauthorizedException('Unknown sender');
  }

  private isKnown(request: Request): boolean {
    const secret = request.headers.authorization?.replace(/^Bearer /, '');
    if (secret && this.crypto.equal(secret, this.env.VAPI_WEBHOOK_SECRET!)) {
      return true;
    }
    const token = request.headers[CALL_TOKEN_HEADER];
    const body = request.body as
      | { call?: { id?: unknown }; message?: { call?: { id?: unknown } } }
      | undefined;
    // Every call named in the body must be the token's, so no other one can be slipped in.
    const callIds = [body?.message?.call?.id, body?.call?.id].filter(
      (id) => id !== undefined,
    );
    return (
      typeof token === 'string' &&
      callIds.length > 0 &&
      callIds.every(
        (id) =>
          typeof id === 'string' &&
          this.crypto.equal(token, this.crypto.keyedHash('call', id)),
      )
    );
  }
}
