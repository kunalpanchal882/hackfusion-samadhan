import { Injectable } from '@nestjs/common';
import { generateText, type LanguageModel, Output } from 'ai';
import type { z } from 'zod';
import { redact } from '../../../common/redact.js';
import {
  resolutionInstructions,
  resolutionPrompt,
} from '../../../constants/prompts/resolution-draft.js';
import {
  triageInstructions,
  triagePrompt,
} from '../../../constants/prompts/triage.js';
import { TRIAGE_MODEL_TIMEOUT_MS } from '../../../constants/triage.js';
import type { Grievance } from '../../../generated/prisma/client.js';
import { ModelRegistry } from '../../../integrations/ai/model-registry.js';
import { highestPriority } from '../../case-core/priority.js';
import type { PolicyRules } from '../../policy/domain/policy-rules.js';
import {
  type Assessment,
  assessmentSchema,
  draftReplySchema,
} from '../domain/assessment.js';
import type { Precedent } from './case-search.service.js';

export interface ModelResult<T> {
  value: T;
  model: string;
  inputTokens?: number;
  outputTokens?: number;
}

const LANGUAGES = { EN: 'English', HI: 'Hindi', MR: 'Marathi' };

/** Structured model calls about one case. No tools, so the text cannot cause an action. */
@Injectable()
export class CaseAssessmentService {
  constructor(private readonly models: ModelRegistry) {}

  /** Null when no model is set up. */
  async assess(
    item: Grievance,
    rules: PolicyRules,
    precedents: Precedent[],
  ): Promise<ModelResult<Assessment> | null> {
    const model = this.models.language('main');
    if (!model) return null;
    const categories = rules.list();
    const nameOf = (id: string) => {
      const row = categories.find((c) => c.categoryId === id);
      return row ? `${row.category}, ${row.subcategory}` : id;
    };
    const result = await this.ask(model, assessmentSchema, {
      name: 'triage',
      instructions: triageInstructions(
        categories.map(
          (row) => `- ${row.categoryId}: ${nameOf(row.categoryId)}`,
        ),
      ),
      prompt: triagePrompt({
        category: `${item.categoryId}: ${nameOf(item.categoryId!)}`,
        complaint: redact(item.description!),
        precedents: precedents.map((p) => `- ${p.complaintText}`),
      }),
    });
    const known = new Set(categories.map((row) => row.categoryId));
    const { value } = result;
    return {
      ...result,
      value: {
        ...value,
        summary: redact(value.summary),
        problem: redact(value.problem),
        // Drops invented categories and the case's own one.
        betterCategoryId:
          value.betterCategoryId && known.has(value.betterCategoryId)
            ? value.betterCategoryId
            : null,
        otherWork: value.otherWork
          .filter(
            (work) =>
              known.has(work.categoryId) && work.categoryId !== item.categoryId,
          )
          .slice(0, 5)
          .map((work) => ({
            ...work,
            reason: redact(work.reason),
            // The model can raise a priority. It never lowers the one that the policy set.
            priority: highestPriority(
              work.priority,
              rules.find(work.categoryId, item.taluka)!.category
                .defaultPriority,
            ),
          })),
      },
    };
  }

  /** Null when the earlier answers do not cover this request. */
  async draftReply(
    item: Grievance,
    precedents: Precedent[],
  ): Promise<ModelResult<string> | null> {
    const model = this.models.language('main');
    if (!model) return null;
    const result = await this.ask(model, draftReplySchema, {
      name: 'resolution-draft',
      instructions: resolutionInstructions(LANGUAGES[item.language]),
      prompt: resolutionPrompt(
        redact(item.description!),
        precedents.flatMap((p) => p.resolutionText ?? []),
      ),
    });
    const reply = redact(result.value.reply).trim();
    return result.value.answerable && reply.length >= 10
      ? { ...result, value: reply.slice(0, 2000) }
      : null;
  }

  private async ask<T>(
    model: LanguageModel,
    schema: z.ZodType<T>,
    request: { name: string; instructions: string; prompt: string },
  ): Promise<ModelResult<T>> {
    const result = await generateText({
      model,
      instructions: request.instructions,
      prompt: request.prompt,
      output: Output.object({ schema }),
      abortSignal: AbortSignal.timeout(TRIAGE_MODEL_TIMEOUT_MS),
      providerOptions: { openai: { store: false } },
      telemetry: {
        functionId: request.name,
        recordInputs: false,
        recordOutputs: false,
      },
    });
    return {
      value: result.output,
      model: result.finalStep.model.modelId,
      inputTokens: result.usage.inputTokens,
      outputTokens: result.usage.outputTokens,
    };
  }
}
