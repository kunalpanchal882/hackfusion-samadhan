import { randomUUID } from 'node:crypto';
import { HttpException, Injectable, Logger } from '@nestjs/common';
import { transcribe } from 'ai';
import { MAX_UPLOAD_BYTES } from '../../../constants/cases.js';
import { TRANSCRIBE_TIMEOUT_MS } from '../../../constants/whatsapp.js';
import { ModelRegistry } from '../../../integrations/ai/model-registry.js';
import type { WhatsAppFile } from '../../../integrations/whatsapp/whatsapp.sender.js';
import { AttachmentsService } from '../../cases/services/attachments.service.js';
import { CaseQueriesService } from '../../cases/services/case-queries.service.js';
import { DraftsService } from '../../cases/services/drafts.service.js';
import type { Contact } from './contacts.service.js';

export type SavedFile =
  | { saved: false }
  /** `spoken` is what a voice note says, or null when nobody could tell. */
  | { saved: true; spoken: string | null };

/** Adds a file from WhatsApp to the complaint being written. */
@Injectable()
export class FilesService {
  private readonly logger = new Logger(FilesService.name);

  constructor(
    private readonly attachments: AttachmentsService,
    private readonly queries: CaseQueriesService,
    private readonly drafts: DraftsService,
    private readonly models: ModelRegistry,
  ) {}

  async save(contact: Contact, file: WhatsAppFile): Promise<SavedFile> {
    if (file.sizeBytes > MAX_UPLOAD_BYTES) return { saved: false };
    const { viewer, conversationId, language } = contact;
    let content: Buffer;
    try {
      content = await file.download();
      if (content.length > MAX_UPLOAD_BYTES) return { saved: false };
      const draft =
        (await this.queries.findDraft(viewer, conversationId)) ??
        (await this.drafts.create(viewer, {
          clientSubmissionId: randomUUID(),
          conversationId,
          language,
        }));
      await this.attachments.add(
        viewer,
        draft.id,
        { purpose: 'COMPLAINT' },
        {
          buffer: content,
          // The service expects names the way browsers send them.
          originalname: Buffer.from(file.name, 'utf8').toString('latin1'),
        },
      );
    } catch (error) {
      if (!(error instanceof HttpException)) {
        this.logger.warn('A WhatsApp file could not be loaded');
      }
      return { saved: false };
    }
    return {
      saved: true,
      spoken: file.voiceNote ? await this.listen(content) : null,
    };
  }

  private async listen(audio: Buffer): Promise<string | null> {
    const model = this.models.transcription();
    if (!model) return null;
    try {
      const { text } = await transcribe({
        model,
        audio,
        abortSignal: AbortSignal.timeout(TRANSCRIBE_TIMEOUT_MS),
      });
      return text.trim() || null;
    } catch (error) {
      const name = error instanceof Error ? error.name : 'UnknownError';
      this.logger.warn(`Voice note not understood: ${name}`);
      return null;
    }
  }
}
