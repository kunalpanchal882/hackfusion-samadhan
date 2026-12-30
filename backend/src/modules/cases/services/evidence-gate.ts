import { ConflictException } from '@nestjs/common';
import type { Grievance, Prisma } from '../../../generated/prisma/client.js';

/**
 * Stops a resolution on photos that nobody could confirm. The check may call them plausible.
 * Anything less needs a person's acceptance. Some categories require both photos, and then a
 * dispute needs a newer after photo. Photos that were added without being required count too.
 */
export async function assertEvidence(
  tx: Prisma.TransactionClient,
  item: Grievance,
): Promise<void> {
  const last = await tx.resolution.findFirst({
    where: { grievanceId: item.id },
    orderBy: { resolvedAt: 'desc' },
  });
  const latest = (purpose: 'BEFORE_RESOLUTION' | 'AFTER_RESOLUTION') =>
    tx.attachment.findFirst({
      where: {
        grievanceId: item.id,
        purpose,
        mimeType: { startsWith: 'image/' },
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
  const before = await latest('BEFORE_RESOLUTION');
  const after = await latest('AFTER_RESOLUTION');
  const isNew = after && (!last || after.createdAt > last.resolvedAt);
  const missing = [
    !before && 'a "before" photo',
    !isNew && 'a new "after" photo',
  ].filter(Boolean);
  if (item.evidenceMode === 'BEFORE_AFTER' && missing.length > 0) {
    throw new ConflictException(`Add ${missing.join(' and ')} first`);
  }

  if (!before || !after) return;

  const review = await tx.evidenceReview.findFirst({
    where: { beforeId: before.id, afterId: after.id },
  });
  if (!review) {
    throw new ConflictException('The photos are still being checked');
  }
  if (review.decision === 'REJECTED') {
    throw new ConflictException('These photos were rejected. Add new ones.');
  }
  if (review.verdict !== 'PLAUSIBLE' && review.decision !== 'ACCEPTED') {
    throw new ConflictException('A supervisor must review these photos first');
  }
}
