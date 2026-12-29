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
import { ClockService } from '../clock/clock.service.js';
import { ALLOWED_UPLOADS, MAX_FILES_PER_CASE } from '../constants/cases.js';
import type { Attachment } from '../generated/prisma/client.js';
import { FileStorage } from '../integrations/storage.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { isFinished, lockCase } from '../tasks/case-support.js';
import { type Viewer, visibleCases } from './viewer.js';

export interface UploadedFile {
  buffer: Buffer;
  originalname: string;
}

@Injectable()
export class AttachmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: FileStorage,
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

    const staff = viewer.actor && viewer.actor.role !== 'CITIZEN';
    const repairPhoto =
      purpose === 'BEFORE_RESOLUTION' || purpose === 'AFTER_RESOLUTION';
    if (staff ? purpose === 'COMPLAINT' : repairPhoto || taskId) {
      throw new ForbiddenException('You cannot add this kind of file');
    }
    // Checked from the content, so a renamed file cannot pass as a photo.
    const mimeType = (await fileTypeFromBuffer(file.buffer))?.mime;
    if (!mimeType || !ALLOWED_UPLOADS.has(mimeType)) {
      throw new BadRequestException(
        'Use a photo, PDF, voice note or short video',
      );
    }
    if (repairPhoto && !mimeType.startsWith('image/')) {
      throw new BadRequestException('Repair evidence must be a photo');
    }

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
        if (taskId) {
          const task = item.tasks.find(({ id }) => id === taskId);
          if (!task) throw new BadRequestException('Unknown task');
          if (
            viewer.actor?.role !== 'SENIOR_OFFICER' &&
            task.departmentId !== viewer.actor?.departmentId
          ) {
            throw new ForbiddenException(
              'This task belongs to another department',
            );
          }
        }
        const created = await tx.attachment.create({
          data: {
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
      where: { id, grievance: visibleCases(viewer) },
    });
    if (!file) throw new NotFoundException('File not found');
    return {
      mimeType: file.mimeType,
      sizeBytes: Number(file.sizeBytes),
      content: this.storage.read(file.storageKey),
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
