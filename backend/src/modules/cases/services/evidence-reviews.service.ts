import type { decideEvidenceSchema, EvidenceReview } from '@hackfusion/shared';
import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { z } from 'zod';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Actor } from '../../auth/decorators/actor.js';
import {
  assertCaseVisible,
  caseScope,
  wordsScope,
} from '../../case-core/case-access.js';
import { notify } from '../../case-core/case-events.js';
import { ClockService } from '../../clock/services/clock.service.js';
import { CaseChangesService } from './case-changes.service.js';

const include = {
  step: { select: { explanation: true } },
  reviewer: { select: { id: true, name: true, role: true } },
} satisfies Prisma.EvidenceReviewInclude;

/** Lets a person settle what the photo check could not. */
@Injectable()
export class EvidenceReviewsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly changes: CaseChangesService,
    private readonly clock: ClockService,
  ) {}

  async list(actor: Actor, grievanceId: string): Promise<EvidenceReview[]> {
    await assertCaseVisible(this.prisma, grievanceId, caseScope(actor));
    const reviews = await this.prisma.evidenceReview.findMany({
      where: { grievanceId, grievance: wordsScope(actor) },
      include,
      orderBy: { createdAt: 'desc' },
    });
    return reviews.map(toView);
  }

  async decide(
    actor: Actor,
    id: string,
    { accept, note }: z.output<typeof decideEvidenceSchema>,
  ): Promise<EvidenceReview> {
    const found = await this.prisma.evidenceReview.findFirst({
      where: { id, grievance: caseScope(actor) },
      include: { after: { select: { uploadedById: true } } },
    });
    if (!found) throw new NotFoundException('Evidence review not found');
    const uploaderId = found.after?.uploadedById;
    if (uploaderId === actor.userId) {
      throw new ForbiddenException('Someone else must review your photo');
    }
    await this.changes.asLead(actor, found.grievanceId, async (tx) => {
      const { count } = await tx.evidenceReview.updateMany({
        where: { id, decision: 'PENDING' },
        data: {
          decision: accept ? 'ACCEPTED' : 'REJECTED',
          reviewerId: actor.userId,
          reviewNote: note,
          reviewedAt: this.clock.now(),
        },
      });
      if (count === 0) {
        throw new ConflictException('This evidence was already reviewed');
      }
      if (uploaderId) {
        await notify(tx, [uploaderId], {
          topic: 'evidence.decided',
          key: id,
          grievanceId: found.grievanceId,
        });
      }
      await this.changes.audit(
        tx,
        actor,
        accept ? 'EVIDENCE_ACCEPTED' : 'EVIDENCE_REJECTED',
        found.grievanceId,
        { reviewId: id, verdict: found.verdict },
      );
    });
    return toView(
      await this.prisma.evidenceReview.findUniqueOrThrow({
        where: { id },
        include,
      }),
    );
  }
}

const toView = (
  item: Prisma.EvidenceReviewGetPayload<{ include: typeof include }>,
): EvidenceReview => ({
  id: item.id,
  beforeId: item.beforeId,
  afterId: item.afterId,
  verdict: item.verdict,
  matched: item.matched,
  suspicious: item.suspicious,
  uncertain: item.uncertain,
  change: item.step?.explanation ?? null,
  decision: item.decision,
  reviewer: item.reviewer,
  reviewNote: item.reviewNote,
  createdAt: item.createdAt.toISOString(),
});
