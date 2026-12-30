import { Injectable } from '@nestjs/common';
import { RESOLUTION_PROMPT_VERSION } from '../../../constants/prompts/resolution-draft.js';
import { TRIAGE_PROMPT_VERSION } from '../../../constants/prompts/triage.js';
import {
  DUPLICATE_WINDOW_DAYS,
  MIN_DUPLICATE_MEANING,
  MIN_SAME_PROBLEM,
} from '../../../constants/triage.js';
import type { Grievance } from '../../../generated/prisma/client.js';
import { traceStep } from '../../../integrations/tracing/tracing.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { isFinished } from '../../case-core/case-status.js';
import { ResolutionsService } from '../../cases/services/resolutions.service.js';
import { PolicyService } from '../../policy/services/policy.service.js';
import type { Assessment } from '../domain/assessment.js';
import { decide } from '../domain/policy-gate.js';
import { forecast, scoreDuplicate } from '../domain/similarity.js';
import {
  assessmentView,
  categoryName,
  duplicatesView,
  forecastView,
  gateView,
} from '../domain/trace-views.js';
import { AgentRunsService } from './agent-runs.service.js';
import { CaseAssessmentService } from './case-assessment.service.js';
import { CaseTracesService } from './case-traces.service.js';
import { CaseSearchService, type Precedent } from './case-search.service.js';
import { PrecedentsService } from './precedents.service.js';
import { TriageChangesService } from './triage-changes.service.js';

interface Decision {
  decision: 'AUTOMATIC ANSWER' | 'HUMAN REVIEW';
  why: string;
}

/**
 * The fixed workflow after a submission. Order and rules are code. Models only fill in two steps:
 * the assessment and the wording of a routine answer. The case already has a department, officer
 * and deadline before this starts, so a failure here never delays it.
 */
@Injectable()
export class TriageService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly policy: PolicyService,
    private readonly search: CaseSearchService,
    private readonly precedents: PrecedentsService,
    private readonly assessments: CaseAssessmentService,
    private readonly changes: TriageChangesService,
    private readonly resolutions: ResolutionsService,
    private readonly runs: AgentRunsService,
    private readonly traces: CaseTracesService,
  ) {}

  /** Returns the decision, which is what the trace shows first. */
  async run(runId: string, grievanceId: string): Promise<Decision | null> {
    const item = await this.prisma.grievance.findUniqueOrThrow({
      where: { id: grievanceId },
    });
    if (isFinished(item.status)) return null;
    await this.traces.handover(grievanceId);
    await traceStep(
      { name: 'Forecast of the deadline', type: 'span' },
      () => this.forecastDeadline(runId, item),
      forecastView,
    );
    // People handle protected cases from start to end. Their text goes to no model here.
    if (item.sensitive || item.identityHiding) {
      return this.keepProtected(runId, item);
    }
    const rules = await this.policy.activeRules();
    const { vector, precedents } = await this.precedents.find(
      runId,
      item,
      rules,
    );
    const assessment = await traceStep(
      {
        name: 'Policy Agent: assess the complaint',
        type: 'agent',
        input: {
          category: categoryName(rules, item.categoryId),
          similarCases: precedents.map(({ id }) => id),
        },
      },
      () => this.assess(runId, item, precedents),
      (found) => assessmentView(found, rules),
    );
    // A text that looks sensitive has just become a protected case, which is never matched.
    const possibleDuplicates =
      vector && !assessment?.sensitive
        ? await traceStep(
            {
              name: 'Search for reports of the same problem',
              type: 'retriever',
              input: { withinDays: DUPLICATE_WINDOW_DAYS, taluka: item.taluka },
            },
            () => this.findDuplicates(runId, item, vector, assessment),
            (found) => duplicatesView(found.compared, found.matches),
          ).then(({ matches }) => matches.length)
        : 0;
    return this.gate(runId, item, {
      assessment,
      precedents,
      possibleDuplicates,
    });
  }

  private async keepProtected(
    runId: string,
    item: Grievance,
  ): Promise<Decision> {
    const why = 'The case is protected';
    return traceStep(
      {
        name: 'Policy gate: automatic answer?',
        type: 'guardrail',
        input: {
          sensitive: item.sensitive,
          identityHiding: item.identityHiding,
        },
      },
      async () => {
        await this.runs.recordStep(runId, 1, {
          agent: 'POLICY',
          input: {},
          details: {
            policyRule: why,
            outcome: 'HUMAN_REVIEW',
            sensitive: true,
          },
        });
        return { decision: 'HUMAN REVIEW', why };
      },
      () => ({
        automaticAnswer: 'REJECTED',
        why,
        effect: 'No AI model reads it. Only people decide.',
      }),
    );
  }

  private async forecastDeadline(runId: string, item: Grievance) {
    const past = await this.search.pastDurations(item.categoryId!);
    const found = forecast(item.submittedAt!, item.slaDays!, past);
    const stepId = await this.runs.recordStep(runId, 0, {
      agent: 'SLA_PREDICTION',
      input: { pastCases: past.length },
      details: {
        breachProbability: found?.breachProbability,
        predictedResolutionAt: found?.predictedResolutionAt,
        explanation: found
          ? `Based on ${found.sampleSize} settled cases of the same category`
          : 'Too few settled cases to forecast',
      },
    });
    if (found?.atRisk) await this.changes.warnAtRisk(item.id, stepId, found);
    return found;
  }

  private async findDuplicates(
    runId: string,
    item: Grievance,
    vector: string,
    assessment: Assessment | null,
  ) {
    const problem = assessment
      ? await this.search.embedProblem(item.id, assessment.problem)
      : null;
    const nearby = await this.search.nearby(item, vector, problem);
    const matches = nearby.flatMap((other) => {
      const score = scoreDuplicate(
        { locality: item.locality, submittedAt: item.submittedAt! },
        other,
        other.similarity,
        other.byProblem ? MIN_SAME_PROBLEM : MIN_DUPLICATE_MEANING,
      );
      return score ? [{ id: other.id, score }] : [];
    });
    const stepId = await this.runs.recordStep(runId, 3, {
      agent: 'DUPLICATE_DETECTION',
      input: { compared: nearby.length },
      details: { explanation: `${matches.length} possible duplicates` },
    });
    await this.changes.saveDuplicates(item.id, stepId, matches);
    return { compared: nearby.length, matches };
  }

  private async assess(
    runId: string,
    item: Grievance,
    precedents: Precedent[],
  ): Promise<Assessment | null> {
    const rules = await this.policy.activeRules();
    const result = await this.assessments.assess(item, rules, precedents);
    if (!result) return null;
    const { value } = result;
    const stepId = await this.runs.recordStep(runId, 2, {
      agent: 'POLICY',
      model: result.model,
      input: { prompt: TRIAGE_PROMPT_VERSION, policy: rules.versionId },
      inputTokens: result.inputTokens,
      outputTokens: result.outputTokens,
      details: {
        output: {
          betterCategoryId: value.betterCategoryId,
          needsSiteVisit: value.needsSiteVisit,
          embeddedInstructions: value.embeddedInstructions,
          otherWork: value.otherWork,
        },
        aiSummary: value.summary,
        sentiment: value.sentiment,
        sensitive: value.sensitive,
        confidence: value.confidence,
        categoryId: item.categoryId,
      },
    });
    await this.changes.applyAssessment(item.id, stepId, value);
    return value;
  }

  private async gate(
    runId: string,
    item: Grievance,
    found: {
      assessment: Assessment | null;
      precedents: Precedent[];
      possibleDuplicates: number;
    },
  ): Promise<Decision> {
    // Read again: the policy may have changed while the model was working.
    const rules = await this.policy.activeRules();
    const { confidenceThreshold } =
      await this.prisma.grievanceCategory.findUniqueOrThrow({
        where: { id: item.categoryId! },
      });
    const settled = found.precedents.filter(
      (p) => p.sameCategory && p.resolutionText,
    );
    const decision = await traceStep(
      {
        name: 'Policy gate: automatic answer?',
        type: 'guardrail',
        input: { category: categoryName(rules, item.categoryId) },
      },
      () =>
        Promise.resolve(
          decide({
            policy: rules.find(item.categoryId!, item.taluka),
            threshold: confidenceThreshold,
            assessment: found.assessment,
            possibleDuplicates: found.possibleDuplicates,
            settledPrecedents: settled.length,
          }),
        ),
      gateView,
    );
    const stepId = await this.runs.recordStep(runId, 4, {
      agent: 'POLICY',
      input: { policy: rules.versionId },
      details: {
        categoryId: item.categoryId,
        threshold: confidenceThreshold,
        confidence: found.assessment?.confidence,
        policyRule: decision.rule,
        outcome: decision.automatic
          ? 'AUTO_RESOLUTION_ALLOWED'
          : 'HUMAN_REVIEW',
      },
    });
    return decision.automatic
      ? this.answer(runId, item, settled, { stepId, rule: decision.rule })
      : { decision: 'HUMAN REVIEW', why: decision.rule };
  }

  private async answer(
    runId: string,
    item: Grievance,
    settled: Precedent[],
    allowed: { stepId: string; rule: string },
  ): Promise<Decision> {
    const reply = await traceStep(
      {
        name: 'Resolution Agent: write the answer',
        type: 'agent',
        input: { fromCases: settled.map(({ id }) => id) },
      },
      () => this.assessments.draftReply(item, settled),
      (written) => ({ answered: written !== null }),
    );
    const explanation = reply
      ? 'Answered from similar settled cases'
      : 'The settled cases do not answer this request';
    await this.runs.recordStep(runId, 5, {
      agent: 'RESOLUTION',
      model: reply?.model,
      input: { prompt: RESOLUTION_PROMPT_VERSION },
      inputTokens: reply?.inputTokens,
      outputTokens: reply?.outputTokens,
      details: {
        explanation,
      },
    });
    if (!reply) return { decision: 'HUMAN REVIEW', why: explanation };
    const sent = await this.resolutions.resolveAutomatically(
      item.id,
      reply.value,
      allowed.stepId,
    );
    return sent
      ? { decision: 'AUTOMATIC ANSWER', why: allowed.rule }
      : { decision: 'HUMAN REVIEW', why: 'A person already works on the case' };
  }
}
