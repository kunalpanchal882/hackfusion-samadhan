import { Injectable } from '@nestjs/common';
import {
  MIN_PRECEDENT_SIMILARITY,
  PRECEDENTS,
} from '../../../constants/triage.js';
import type { Grievance } from '../../../generated/prisma/client.js';
import { EMBEDDING_MODEL } from '../../../integrations/ai/model-registry.js';
import { traceStep } from '../../../integrations/tracing/tracing.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { PolicyRules } from '../../policy/domain/policy-rules.js';
import { precedentsView } from '../domain/trace-views.js';
import { AgentRunsService } from './agent-runs.service.js';
import { CaseSearchService, type Precedent } from './case-search.service.js';

/** Finds similar past cases and keeps which ones were used for a decision. */
@Injectable()
export class PrecedentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly search: CaseSearchService,
    private readonly runs: AgentRunsService,
  ) {}

  /** The vector is null when no embedding model is set up. */
  find(runId: string, item: Grievance, rules: PolicyRules) {
    return traceStep(
      {
        name: 'Vector search: similar past cases',
        type: 'retriever',
        input: { atMost: PRECEDENTS, minSimilarity: MIN_PRECEDENT_SIMILARITY },
      },
      async () => {
        const vector = await this.search.embedCase(item);
        const precedents = vector
          ? await this.search.precedents(vector, item.categoryId!)
          : [];
        await this.record(runId, precedents);
        return { vector, precedents };
      },
      ({ precedents }) => precedentsView(precedents, rules),
    );
  }

  private async record(runId: string, precedents: Precedent[]) {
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
}
