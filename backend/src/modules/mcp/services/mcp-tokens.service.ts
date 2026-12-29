import type { McpToken } from '@hackfusion/shared';
import type { AuthInfo } from '@modelcontextprotocol/server';
import { Inject, Injectable } from '@nestjs/common';
import type { McpTokenVerifier } from '@nestjs/mcp';
import { CryptoService } from '../../../common/crypto.service.js';
import { ENV } from '../../../config/config.module.js';
import type { Env } from '../../../config/env.js';
import type { Actor } from '../../auth/decorators/actor.js';
import { SessionsService } from '../../auth/services/sessions.service.js';

export const CITIZEN_SCOPE = 'citizen';
export const STAFF_SCOPE = 'staff';
const LIFETIME_S = 60 * 60;

export const mcpUrl = (env: Env) => new URL('/api/v1/mcp', env.API_URL).href;

/**
 * Lets an outside agent act for one signed-in person for an hour. The token names a session, not a
 * role: rights are read again on each request, and signing out ends every token at once.
 */
@Injectable()
export class McpTokensService implements McpTokenVerifier {
  constructor(
    private readonly crypto: CryptoService,
    private readonly sessions: SessionsService,
    @Inject(ENV) private readonly env: Env,
  ) {}

  issue(actor: Actor): McpToken {
    const expiresAt = Math.floor(Date.now() / 1000) + LIFETIME_S;
    const claims = `${actor.sessionId}.${expiresAt}`;
    return {
      token: `${claims}.${this.crypto.keyedHash('mcp', claims)}`,
      url: mcpUrl(this.env),
      expiresAt: new Date(expiresAt * 1000).toISOString(),
    };
  }

  async verifyAccessToken(token: string): Promise<AuthInfo | null> {
    const [sessionId, expiry, signature, ...rest] = token.split('.');
    if (!sessionId || !expiry || !signature || rest.length > 0) return null;
    const expected = this.crypto.keyedHash('mcp', `${sessionId}.${expiry}`);
    const expiresAt = Number(expiry);
    if (
      !this.crypto.equal(signature, expected) ||
      expiresAt * 1000 <= Date.now()
    ) {
      return null;
    }
    const actor = await this.sessions.resolveById(sessionId);
    if (!actor || actor.role === 'ADMIN') return null;
    return {
      token,
      clientId: actor.userId,
      scopes: [actor.role === 'CITIZEN' ? CITIZEN_SCOPE : STAFF_SCOPE],
      expiresAt,
      resource: new URL(mcpUrl(this.env)),
      extra: { actor },
    };
  }
}
