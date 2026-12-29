import { Injectable } from '@nestjs/common';
import { CryptoService } from '../../../common/crypto.service.js';
import type { Viewer } from '../../cases/decorators/viewer.js';
import { ConversationsService } from '../../cases/services/conversations.service.js';
import { RepliesService } from './replies.service.js';

@Injectable()
export class ContinueLinksService {
  constructor(
    private readonly crypto: CryptoService,
    private readonly conversations: ConversationsService,
    private readonly replies: RepliesService,
  ) {}

  /** An old or used link leads to the same page, without the conversation. */
  async open(
    viewer: Viewer,
    token: string,
  ): Promise<{ asGuest: boolean; location: string }> {
    const guestTokenHash = this.crypto.hashToken(token);
    const location = this.replies.link('/report');
    if (viewer.actor) {
      if (viewer.actor.role === 'CITIZEN') {
        await this.conversations.claim({ guestTokenHash }, viewer.actor.userId);
      }
      return { asGuest: false, location };
    }
    const open = await this.conversations.current({ guestTokenHash });
    return { asGuest: open !== null, location };
  }
}
