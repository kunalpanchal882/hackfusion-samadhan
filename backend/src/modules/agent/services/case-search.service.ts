import { Injectable } from '@nestjs/common';
import { embed, type EmbeddingModel } from 'ai';
import { redact } from '../../../common/redact.js';
import {
  DUPLICATE_CANDIDATES,
  DUPLICATE_WINDOW_DAYS,
  MIN_PRECEDENT_SIMILARITY,
  PRECEDENTS,
  TRIAGE_MODEL_TIMEOUT_MS,
} from '../../../constants/triage.js';
import type { Grievance } from '../../../generated/prisma/client.js';
import {
  EMBEDDING_DIMENSIONS,
  EMBEDDING_MODEL,
  ModelRegistry,
} from '../../../integrations/ai/model-registry.js';
import { PrismaService } from '../../../prisma/prisma.service.js';

export interface Precedent {
  id: string;
  complaintText: string;
  resolutionText: string | null;
  status: string;
  categoryId: string;
  sameCategory: boolean;
  similarity: number;
}

export interface NearbyReport {
  id: string;
  locality: string | null;
  submittedAt: Date;
  similarity: number;
  /** True when the named problems were compared, false for the original texts. */
  byProblem: boolean;
}

export const embeddingOptions = {
  google: { outputDimensionality: EMBEDDING_DIMENSIONS },
};

/** Finds past and recent cases by meaning. Both sets use the same embedding model. */
@Injectable()
export class CaseSearchService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly models: ModelRegistry,
  ) {}

  /** Saves and returns the vector, or null when no embedding model is set up. */
  async embedCase(item: Grievance): Promise<string | null> {
    const model = this.models.embedding();
    if (!model || !item.description) return null;
    const vector = await this.vectorOf(model, item.description);
    await this.prisma.$executeRaw`
      UPDATE "Grievance" SET embedding = ${vector}::vector, "embeddingModel" = ${EMBEDDING_MODEL}
      WHERE id = ${item.id}`;
    return vector;
  }

  /** Saves and returns the vector of the problem as the model named it in English. */
  async embedProblem(id: string, problem: string): Promise<string | null> {
    const model = this.models.embedding();
    if (!model || !problem.trim()) return null;
    const vector = await this.vectorOf(model, problem);
    await this.prisma.$executeRaw`
      UPDATE "Grievance" SET "problemEmbedding" = ${vector}::vector WHERE id = ${id}`;
    return vector;
  }

  async precedents(vector: string, categoryId: string): Promise<Precedent[]> {
    return this.prisma.$queryRaw<Precedent[]>`
      SELECT grievance_id AS id, complaint_text AS "complaintText",
             resolution_text AS "resolutionText", status,
             category_id AS "categoryId", category_id = ${categoryId} AS "sameCategory",
             1 - (embedding <=> ${vector}::vector) AS similarity
      FROM mock_grievance_history
      WHERE "embeddingModel" = ${EMBEDDING_MODEL} AND NOT sensitive AND NOT identity_hiding
        AND 1 - (embedding <=> ${vector}::vector) >= ${MIN_PRECEDENT_SIMILARITY}
      ORDER BY embedding <=> ${vector}::vector LIMIT ${PRECEDENTS}`;
  }

  /**
   * Reports from shortly before and after this one. Later ones count too, because a retried check
   * can run after theirs. Leaves out protected cases, so a match never reveals that one exists.
   */
  async nearby(
    item: Grievance,
    vector: string,
    problem: string | null,
  ): Promise<NearbyReport[]> {
    const window = DUPLICATE_WINDOW_DAYS * 86_400_000;
    const submitted = item.submittedAt!.getTime();
    const [from, to] = [submitted - window, submitted + window].map(
      (time) => new Date(time),
    );
    return this.prisma.$queryRaw<NearbyReport[]>`
      SELECT id, locality, "submittedAt",
             1 - coalesce("problemEmbedding" <=> ${problem}::vector,
                          embedding <=> ${vector}::vector) AS similarity,
             ("problemEmbedding" <=> ${problem}::vector) IS NOT NULL AS "byProblem"
      FROM "Grievance"
      WHERE id <> ${item.id} AND taluka = ${item.taluka}
        AND "submittedAt" BETWEEN ${from} AND ${to}
        AND "embeddingModel" = ${EMBEDDING_MODEL}
        AND NOT sensitive AND NOT "identityHiding" AND status <> 'CLOSED'
      ORDER BY similarity DESC LIMIT ${DUPLICATE_CANDIDATES}`;
  }

  /** Days that settled cases of the same category took. */
  async pastDurations(categoryId: string): Promise<number[]> {
    const rows = await this.prisma.historicalGrievance.findMany({
      where: { categoryId, resolvedOn: { not: null } },
      select: { submittedOn: true, resolvedOn: true },
    });
    return rows.map(
      (row) =>
        (row.resolvedOn!.getTime() - row.submittedOn.getTime()) / 86_400_000,
    );
  }

  private async vectorOf(model: EmbeddingModel, text: string) {
    const { embedding } = await embed({
      model,
      value: redact(text),
      providerOptions: embeddingOptions,
      abortSignal: AbortSignal.timeout(TRIAGE_MODEL_TIMEOUT_MS),
      telemetry: { recordInputs: false, recordOutputs: false },
    });
    return JSON.stringify(embedding);
  }
}
