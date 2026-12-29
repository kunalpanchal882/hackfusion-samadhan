import type { ExternalChannel, Language } from '@hackfusion/shared';
import { Injectable } from '@nestjs/common';
import type { MessageText } from '../../../constants/notifications/text.js';
import type { Prisma } from '../../../generated/prisma/client.js';

@Injectable()
export class TemplatesService {
  /** Stores a new version when the text in the code changed, so old messages keep their wording. */
  async currentId(
    tx: Prisma.TransactionClient,
    key: string,
    language: Language,
    channel: ExternalChannel,
    { title, body }: MessageText,
  ): Promise<string> {
    const latest = await tx.notificationTemplate.findFirst({
      where: { key, language, channel },
      orderBy: { version: 'desc' },
    });
    if (latest?.subject === title && latest.body === body) return latest.id;
    const created = await tx.notificationTemplate.create({
      data: {
        key,
        language,
        channel,
        subject: title,
        body,
        version: (latest?.version ?? 0) + 1,
      },
    });
    return created.id;
  }
}
