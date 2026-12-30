import { Injectable, Logger } from '@nestjs/common';
import { redact } from '../../../common/redact.js';
import { COMPARE_WITH_LATEST } from '../../../constants/evidence.js';
import { EVIDENCE_PROMPT_VERSION } from '../../../constants/prompts/evidence-check.js';
import type {
  Attachment,
  Grievance,
} from '../../../generated/prisma/client.js';
import { traceStep } from '../../../integrations/tracing/tracing.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { activeStaff } from '../../case-core/assignment.js';
import { notify } from '../../case-core/case-events.js';
import { ClockService } from '../../clock/services/clock.service.js';
import { type Findings, isCopy, weighEvidence } from '../domain/evidence.js';
import { AgentRunsService } from './agent-runs.service.js';
import { PhotoComparisonService } from './photo-comparison.service.js';

/** Checks the latest pair of repair photos. The result is advice for a person. */
@Injectable()
export class EvidenceCheckService {
  private readonly logger = new Logger(EvidenceCheckService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly photos: PhotoComparisonService,
    private readonly runs: AgentRunsService,
    private readonly clock: ClockService,
  ) {}

  /** Returns what the trace shows, or null when there was nothing to compare. */
  async run(runId: string, grievanceId: string): Promise<Findings | null> {
    const item = await this.prisma.grievance.findUniqueOrThrow({
      where: { id: grievanceId },
    });
    const [before, after] = await Promise.all([
      this.latest(grievanceId, 'BEFORE_RESOLUTION'),
      this.latest(grievanceId, 'AFTER_RESOLUTION'),
    ]);
    if (!before || !after) return null;
    const done = await this.prisma.evidenceReview.findFirst({
      where: { beforeId: before.id, afterId: after.id },
    });
    if (done) return null;

    const comparison = await this.compare(item, before, after);
    const now = this.clock.now();
    const findings = weighEvidence({
      before,
      after,
      reused: await this.findReuse(after, before.id),
      workStartedAt: await this.workStartedAt(item),
      now,
      comparison: comparison?.value ?? null,
    });
    const change = comparison && redact(comparison.value.change).slice(0, 300);
    const stepId = await this.runs.recordStep(runId, 0, {
      agent: 'EVIDENCE_VERIFICATION',
      model: comparison?.model,
      input: { prompt: EVIDENCE_PROMPT_VERSION },
      inputTokens: comparison?.inputTokens,
      outputTokens: comparison?.outputTokens,
      details: { explanation: change ?? 'Compared without a model' },
    });
    await this.prisma.$transaction(async (tx) => {
      const review = await tx.evidenceReview.create({
        data: {
          ...findings,
          grievanceId,
          taskId: after.taskId,
          beforeId: before.id,
          afterId: after.id,
          stepId,
          createdAt: now,
        },
      });
      await tx.auditLog.create({
        data: {
          actor: 'AI_SYSTEM',
          stepId,
          action: 'EVIDENCE_CHECKED',
          entityType: 'EvidenceReview',
          entityId: review.id,
          grievanceId,
          summary: `Verdict ${findings.verdict}`,
          createdAt: now,
        },
      });
      if (findings.verdict === 'PLAUSIBLE') return;
      const supervisors = await activeStaff(
        tx,
        'SUPERVISOR',
        item.departmentId!,
      );
      const reviewers =
        supervisors.length > 0
          ? supervisors
          : await activeStaff(tx, 'SENIOR_OFFICER');
      await notify(
        tx,
        reviewers.map(({ id }) => id),
        { topic: 'evidence.review', key: review.id, grievanceId },
      );
    });
    return findings;
  }

  private latest(
    grievanceId: string,
    purpose: 'BEFORE_RESOLUTION' | 'AFTER_RESOLUTION',
  ) {
    return this.prisma.attachment.findFirst({
      where: { grievanceId, purpose, mimeType: { startsWith: 'image/' } },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
  }

  /** A failed comparison is not a failed check: the facts still go to a person. */
  private compare(item: Grievance, before: Attachment, after: Attachment) {
    return traceStep(
      { name: 'Compare the before and after photos', type: 'agent' },
      () => this.askModel(item, before, after),
      (result) =>
        result
          ? {
              samePlace: result.value.samePlace,
              problemBefore: result.value.problemBefore,
              problemAfter: result.value.problemAfter,
            }
          : { compared: false, why: 'Protected case, or no model answered' },
    );
  }

  private async askModel(
    item: Grievance,
    before: Attachment,
    after: Attachment,
  ) {
    // Photos of protected cases go to no model.
    if (item.sensitive || item.identityHiding) return null;
    try {
      return await this.photos.compare(item.description ?? '', before, after);
    } catch (error) {
      this.logger.warn(`Photos not compared: ${(error as Error).name}`);
      return null;
    }
  }

  private async findReuse(after: Attachment, beforeId: string) {
    const others = await this.prisma.attachment.findMany({
      where: {
        // Before and after are compared separately, because they should look alike.
        id: { notIn: [after.id, beforeId] },
        mimeType: { startsWith: 'image/' },
      },
      orderBy: { createdAt: 'desc' },
      take: COMPARE_WITH_LATEST,
      select: {
        grievanceId: true,
        sha256: true,
        perceptualHash: true,
        capturedAt: true,
        latitude: true,
        longitude: true,
      },
    });
    const copies = others.filter((other) => isCopy(after, other));
    if (copies.some((copy) => copy.grievanceId !== after.grievanceId)) {
      return 'another-case';
    }
    return copies.length > 0 ? 'this-case' : null;
  }

  private async workStartedAt(item: Grievance): Promise<Date> {
    const disputed = await this.prisma.resolution.findFirst({
      where: { grievanceId: item.id, response: 'DISPUTE' },
      orderBy: { respondedAt: 'desc' },
    });
    return disputed?.respondedAt ?? item.submittedAt!;
  }
}
