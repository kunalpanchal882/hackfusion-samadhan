import { Injectable } from '@nestjs/common';
import { RESOLUTION_PROMPT_VERSION } from '../../../constants/prompts/resolution-draft.js';
import { TRIAGE_PROMPT_VERSION } from '../../../constants/prompts/triage.js';
import {
  MIN_DUPLICATE_MEANING,
  MIN_SAME_PROBLEM,
} from '../../../constants/triage.js';
import type { Grievance } from '../../../generated/prisma/client.js';
import { EMBEDDING_MODEL } from '../../../integrations/ai/model-registry.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { isFinished } from '../../case-core/case-status.js';
import { ResolutionsService } from '../../cases/services/resolutions.service.js';
import { PolicyService } from '../../policy/services/policy.service.js';
import type { Assessment } from '../domain/assessment.js';
import { decide } from '../domain/policy-gate.js';
import { forecast, scoreDuplicate } from '../domain/similarity.js';
import { AgentRunsService } from './agent-runs.service.js';
import { CaseAssessmentService } from './case-assessment.service.js';
import { CaseSearchService, type Precedent } from './case-search.service.js';
import { TriageChangesService } from './triage-changes.service.js';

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
    private readonly assessments: CaseAssessmentService,
    private readonly changes: TriageChangesService,
    private readonly resolutions: ResolutionsService,
    private readonly runs: AgentRunsService,
  ) {}

  async run(runId: string, grievanceId: string): Promise<void> {
    const item = await this.prisma.grievance.findUniqueOrThrow({
      where: { id: grievanceId },
    });
    if (isFinished(item.status)) return;
    await this.forecastDeadline(runId, item);
    // People handle protected cases from start to end. Their text goes to no model here.
    if (item.sensitive || item.identityHiding) {
      await this.runs.recordStep(runId, 1, {
        agent: 'POLICY',
        input: {},
        details: {
          policyRule: 'The case is protected',
          outcome: 'HUMAN_REVIEW',
          sensitive: true,
        },
      });
      return;
    }
    const vector = await this.search.embedCase(item);
    const precedents = vector
      ? await this.search.precedents(vector, item.categoryId!)
      : [];
    await this.recordPrecedents(runId, precedents);
    const assessment = await this.assess(runId, item, precedents);
    // A text that looks sensitive has just become a protected case, which is never matched.
    const possibleDuplicates =
      vector && !assessment?.sensitive
        ? await this.findDuplicates(runId, item, vector, assessment)
        : 0;
    await this.gate(runId, item, {
      assessment,
      precedents,
      possibleDuplicates,
    });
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
  }

  private async recordPrecedents(runId: string, precedents: Precedent[]) {
    const stepId = await this.runs.recordStep(runId, 1, {
      agent: 'RETRIEVAL',
      model: EMBEDDING_MODEL,
      input: {},
      details: { explanation: `${precedents.length} similar past cases found` },
    });
    await this.prisma.retrievedCase.createMany({
      data: precedents.map((precedent, index) => ({
        stepId,
        historicalId: precedent.id,
        rank: index + 1,
        similarity: precedent.similarity,
        rationale: precedent.sameCategory
          ? 'Similar text and the same category'
          : 'Similar text in another category',
      })),
    });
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
    return matches.length;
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
  ) {
    // Read again: the policy may have changed while the model was working.
    const rules = await this.policy.activeRules();
    const { confidenceThreshold } =
      await this.prisma.grievanceCategory.findUniqueOrThrow({
        where: { id: item.categoryId! },
      });
    const settled = found.precedents.filter(
      (p) => p.sameCategory && p.resolutionText,
    );
    const decision = decide({
      policy: rules.find(item.categoryId!, item.taluka),
      threshold: confidenceThreshold,
      assessment: found.assessment,
      possibleDuplicates: found.possibleDuplicates,
      settledPrecedents: settled.length,
    });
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
    if (!decision.automatic) return;

    const reply = await this.assessments.draftReply(item, settled);
    await this.runs.recordStep(runId, 5, {
      agent: 'RESOLUTION',
      model: reply?.model,
      input: { prompt: RESOLUTION_PROMPT_VERSION },
      inputTokens: reply?.inputTokens,
      outputTokens: reply?.outputTokens,
      details: {
        explanation: reply
          ? 'Answered from similar settled cases'
          : 'The settled cases do not answer this request',
      },
    });
    if (reply) {
      await this.resolutions.resolveAutomatically(item.id, reply.value, stepId);
    }
  }
}
