import type { AiReview } from '@hackfusion/shared';
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Actor } from '../../auth/decorators/actor.js';
import {
  assertCaseVisible,
  caseScope,
  wordsScope,
} from '../../case-core/case-access.js';
import { TRIAGE_TRIGGER } from '../../case-core/case-events.js';
import type { Assessment } from '../domain/assessment.js';

/** What the assistant found about one case, for staff to check. */
@Injectable()
export class AiReviewService {
  constructor(private readonly prisma: PrismaService) {}

  async get(actor: Actor, grievanceId: string): Promise<AiReview> {
    await assertCaseVisible(this.prisma, grievanceId, caseScope(actor));
    const run = await this.prisma.agentRun.findFirst({
      where: {
        grievanceId,
        trigger: TRIAGE_TRIGGER,
        grievance: wordsScope(actor),
      },
      orderBy: { createdAt: 'desc' },
      include: {
        steps: {
          orderBy: { sequence: 'asc' },
          include: {
            evidence: {
              orderBy: { rank: 'asc' },
              include: { historical: true },
            },
          },
        },
      },
    });
    const steps = run?.steps ?? [];
    const assessed = steps.find((step) => step.aiSummary);
    const output = assessed?.output as Partial<Assessment> | undefined;
    const decided = steps.findLast((step) => step.policyRule);
    const answered = steps.find((step) => step.agent === 'RESOLUTION');
    const predicted = steps.find((step) => step.agent === 'SLA_PREDICTION');
    return {
      status: run?.status ?? 'SKIPPED',
      summary: assessed?.aiSummary ?? null,
      sentiment: assessed?.sentiment ?? null,
      confidence: assessed?.confidence ?? null,
      model: assessed?.model ?? null,
      suggestedCategoryId: output?.betterCategoryId ?? null,
      instructionsIgnored: output?.embeddedInstructions ?? false,
      suggestedTasks: (output?.otherWork ?? []).map((work) => ({
        ...work,
        priority: work.priority ?? null,
        reason: work.reason ?? null,
      })),
      // The rules may allow an answer that nobody could write. Then a person still decides.
      policyReason:
        answered && !answered.model
          ? answered.explanation
          : (decided?.policyRule ?? null),
      automaticAnswer: Boolean(answered?.model),
      breachProbability: predicted?.breachProbability ?? null,
      predictedResolutionAt:
        predicted?.predictedResolutionAt?.toISOString() ?? null,
      similarCases: steps.flatMap((step) =>
        step.evidence.map(({ rank, similarity, rationale, historical }) => ({
          id: historical.id,
          rank,
          similarity,
          rationale,
          complaint: historical.complaintText,
          resolution: historical.resolutionText,
          status: historical.status,
        })),
      ),
    };
  }
}
