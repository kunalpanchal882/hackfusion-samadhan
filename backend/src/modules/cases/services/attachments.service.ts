import { createHash } from 'node:crypto';
import type { Readable } from 'node:stream';
import type { CaseAttachment, uploadSchema } from '@hackfusion/shared';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { fileTypeFromBuffer } from 'file-type';
import type { z } from 'zod';
import { ClockService } from '../../clock/services/clock.service.js';
import {
  ALLOWED_UPLOADS,
  MAX_FILES_PER_CASE,
} from '../../../constants/cases.js';
import type { Grievance, Prisma } from '../../../generated/prisma/client.js';
import { ImageInspector } from '../../../integrations/images/image-inspector.js';
import { FileStorage } from '../../../integrations/storage/file-storage.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { isFinished } from '../../case-core/case-status.js';
import { notify, queueEvidenceCheck } from '../../case-core/case-events.js';
import { notifyCitizen } from '../../case-core/citizen-updates.js';
import { wordsScope } from '../../case-core/case-access.js';
import { lockCase } from '../../case-core/case-lock.js';
import { isStaff, type Viewer, visibleCases } from '../decorators/viewer.js';
import { toAttachment, uploader } from '../mappers/attachment.mapper.js';
import { CaseChangesService } from './case-changes.service.js';

export interface UploadedFile {
  buffer: Buffer;
  originalname: string;
}

@Injectable()
export class AttachmentsService {
  private readonly logger = new Logger(AttachmentsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: FileStorage,
    private readonly images: ImageInspector,
    private readonly clock: ClockService,
    private readonly changes: CaseChangesService,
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
          return tx.attachment.findUniqueOrThrow({
            where: { id: copy.id },
            include: uploader,
          });
        }
        assertTakesFiles(item.status, purpose);
        if (item.attachments.length >= MAX_FILES_PER_CASE) {
          throw new ConflictException('This case has too many files');
        }
        if (taskId) assertOwnTask(viewer, item.tasks, taskId);
        const now = this.clock.now();
        const created = await tx.attachment.create({
          include: uploader,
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
            createdAt: now,
          },
        });
        if (isRepairPhoto(purpose)) await queueEvidenceCheck(tx, grievanceId);
        else await tellOtherSide(tx, viewer, item, now);
        return created;
      });
      saved = attachment.storageKey === storageKey;
      return toAttachment(attachment);
    } finally {
      if (!saved) await this.storage.remove(storageKey);
    }
  }

  /** Only before sending. Afterwards a file is part of the record that staff work from. */
  async remove(viewer: Viewer, id: string): Promise<void> {
    const file = await this.prisma.attachment.findFirst({
      where: { id, grievance: visibleCases(viewer) },
      select: { grievanceId: true, storageKey: true },
    });
    if (!file) throw new NotFoundException('File not found');
    await this.changes.asOwner(
      viewer,
      file.grievanceId,
      async (tx, _rules, item) => {
        if (item.status !== 'DRAFT') {
          throw new ConflictException('This complaint was already submitted');
        }
        // A second click finds nothing left to delete.
        await tx.attachment.deleteMany({ where: { id } });
      },
    );
    try {
      await this.storage.remove(file.storageKey);
    } catch {
      // Nobody can open it any more, so the citizen need not try again.
      this.logger.warn(`The content of removed file ${id} is still stored`);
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

type Purpose = CaseAttachment['purpose'];
const isRepairPhoto = (purpose: Purpose) =>
  purpose === 'BEFORE_RESOLUTION' || purpose === 'AFTER_RESOLUTION';

/**
 * After a fix is reported, both sides may still add photos until the citizen answers. The repair
 * photos themselves stay as they were checked. A closed case takes nothing more.
 */
function assertTakesFiles(status: Grievance['status'], purpose: Purpose) {
  const extraProof = status === 'RESOLVED' && purpose === 'EVIDENCE';
  if (isFinished(status) && !extraProof) {
    throw new ConflictException('This case is not open');
  }
}

/** At most one update a day for each case, however many photos arrive. */
async function tellOtherSide(
  tx: Prisma.TransactionClient,
  viewer: Viewer,
  item: Grievance,
  now: Date,
) {
  const key = `files:${item.id}:${now.toISOString().slice(0, 10)}`;
  if (isStaff(viewer)) {
    await notifyCitizen(tx, item.id, 'case.progress', key);
    // While a fix waits for an answer, that answer tells the department.
  } else if (item.assigneeId && item.status !== 'RESOLVED') {
    await notify(tx, [item.assigneeId], {
      topic: 'details.received',
      key,
      grievanceId: item.id,
    });
  }
}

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
