import type { CaseAttachment } from '@hackfusion/shared';
import type { Prisma } from '../../../generated/prisma/client.js';

export const uploader = {
  uploadedBy: { select: { role: true } },
} satisfies Prisma.AttachmentInclude;

type AttachmentRecord = Prisma.AttachmentGetPayload<{
  include: typeof uploader;
}>;

/** Says which side added the file, never who. */
export const toAttachment = (file: AttachmentRecord): CaseAttachment => ({
  id: file.id,
  purpose: file.purpose,
  // A guest has no account.
  fromStaff: file.uploadedBy !== null && file.uploadedBy.role !== 'CITIZEN',
  taskId: file.taskId,
  mimeType: file.mimeType,
  sizeBytes: Number(file.sizeBytes),
  createdAt: file.createdAt.toISOString(),
});
