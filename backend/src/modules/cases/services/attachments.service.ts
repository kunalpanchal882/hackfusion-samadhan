import { createHash } from 'node:crypto';
import type { Readable } from 'node:stream';
import type { CaseAttachment, uploadSchema } from '@hackfusion/shared';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { fileTypeFromBuffer } from 'file-type';
import type { z } from 'zod';
import { ClockService } from '../../clock/services/clock.service.js';
import {
  ALLOWED_UPLOADS,
  MAX_FILES_PER_CASE,
} from '../../../constants/cases.js';
import type { Attachment } from '../../../generated/prisma/client.js';
import { ImageInspector } from '../../../integrations/images/image-inspector.js';
import { FileStorage } from '../../../integrations/storage/file-storage.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { isFinished } from '../../case-core/case-status.js';
import { queueEvidenceCheck } from '../../case-core/case-events.js';
import { wordsScope } from '../../case-core/case-access.js';
import { lockCase } from '../../case-core/case-lock.js';
import { isStaff, type Viewer, visibleCases } from '../decorators/viewer.js';

export interface UploadedFile {
  buffer: Buffer;
  originalname: string;
}

@Injectable()
export class AttachmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: FileStorage,
    private readonly images: ImageInspector,
    private readonly clock: ClockService,
  ) {}

  async add(
    viewer: Viewer,
    grievanceId: string,
    { purpose, taskId }: z.output<typeof uploadSchema>,
    file: UploadedFile | undefined,
  ): Promise<CaseAttachment> {
    if (!file?.buffer.length) throw new BadRequestException('Choose a file');
    const visible = await this.prisma.grievance.findFirst({
      where: { AND: [{ id: grievanceId }, visibleCases(viewer)] },
      select: { id: true },
    });
    if (!visible) throw new NotFoundException('Case not found');

    assertPurpose(viewer, purpose, taskId);
    const mimeType = await detectType(file.buffer, purpose);

    const isImage = mimeType.startsWith('image/');
    const facts = isImage ? await this.images.inspect(file.buffer) : {};
    const sha256 = createHash('sha256').update(file.buffer).digest('hex');
    const storageKey = await this.storage.save(file.buffer);
    let saved = false;
    try {
      const attachment = await this.prisma.$transaction(async (tx) => {
        await lockCase(tx, grievanceId);
        const item = await tx.grievance.findUniqueOrThrow({
          where: { id: grievanceId },
          include: {
            attachments: { select: { id: true, sha256: true, purpose: true } },
            tasks: { select: { id: true, departmentId: true } },
          },
        });
        // A retried upload returns the first copy.
        const copy = item.attachments.find(
          (other) => other.sha256 === sha256 && other.purpose === purpose,
        );
        if (copy) {
          return tx.attachment.findUniqueOrThrow({ where: { id: copy.id } });
        }
        if (isFinished(item.status)) {
          throw new ConflictException('This case is not open');
        }
        if (item.attachments.length >= MAX_FILES_PER_CASE) {
          throw new ConflictException('This case has too many files');
        }
        if (taskId) assertOwnTask(viewer, item.tasks, taskId);
        const created = await tx.attachment.create({
          data: {
            ...facts,
            grievanceId,
            taskId,
            purpose,
            uploadedById: viewer.actor?.userId,
            // Browsers send UTF-8 names that arrive decoded as Latin-1.
            originalName: Buffer.from(file.originalname, 'latin1')
              .toString('utf8')
              .slice(0, 200),
            storageKey,
            mimeType,
            sizeBytes: file.buffer.length,
            sha256,
            createdAt: this.clock.now(),
          },
        });
        if (isRepairPhoto(purpose)) await queueEvidenceCheck(tx, grievanceId);
        return created;
      });
      saved = attachment.storageKey === storageKey;
      return toAttachment(attachment);
    } finally {
      if (!saved) await this.storage.remove(storageKey);
    }
  }

  async open(
    viewer: Viewer,
    id: string,
  ): Promise<{ mimeType: string; sizeBytes: number; content: Readable }> {
    const file = await this.prisma.attachment.findFirst({
      where: {
        id,
        grievance: {
          AND: [
            visibleCases(viewer),
            viewer.actor ? wordsScope(viewer.actor) : {},
          ],
        },
      },
    });
    if (!file) throw new NotFoundException('File not found');
    return {
      mimeType: file.mimeType,
      sizeBytes: Number(file.sizeBytes),
      content: await this.storage.read(file.storageKey),
    };
  }
}

const toAttachment = (file: Attachment): CaseAttachment => ({
  id: file.id,
  purpose: file.purpose,
  taskId: file.taskId,
  mimeType: file.mimeType,
  sizeBytes: Number(file.sizeBytes),
  createdAt: file.createdAt.toISOString(),
});

type Purpose = CaseAttachment['purpose'];
const isRepairPhoto = (purpose: Purpose) =>
  purpose === 'BEFORE_RESOLUTION' || purpose === 'AFTER_RESOLUTION';

/** Citizens add complaint files. Staff add evidence and repair photos. Admins only look. */
function assertPurpose(viewer: Viewer, purpose: Purpose, taskId?: string) {
  const allowed = isStaff(viewer)
    ? purpose !== 'COMPLAINT' && viewer.actor?.role !== 'ADMIN'
    : !isRepairPhoto(purpose) && !taskId;
  if (!allowed) {
    throw new ForbiddenException('You cannot add this kind of file');
  }
}

/** Checked from the content, so a renamed file cannot pass as a photo. */
async function detectType(content: Buffer, purpose: Purpose): Promise<string> {
  const mimeType = (await fileTypeFromBuffer(content))?.mime;
  if (!mimeType || !ALLOWED_UPLOADS.has(mimeType)) {
    throw new BadRequestException(
      'Use a photo, PDF, voice note or short video',
    );
  }
  if (isRepairPhoto(purpose) && !mimeType.startsWith('image/')) {
    throw new BadRequestException('Repair evidence must be a photo');
  }
  return mimeType;
}

function assertOwnTask(
  { actor }: Viewer,
  tasks: { id: string; departmentId: string }[],
  taskId: string,
) {
  const task = tasks.find(({ id }) => id === taskId);
  if (!task) throw new BadRequestException('Unknown task');
  if (
    actor?.role !== 'SENIOR_OFFICER' &&
    task.departmentId !== actor?.departmentId
  ) {
    throw new ForbiddenException('This task belongs to another department');
  }
}
