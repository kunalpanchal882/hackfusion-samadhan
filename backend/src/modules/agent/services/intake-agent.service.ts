import type { ChatMessage } from '@hackfusion/shared';
import { Injectable, Logger } from '@nestjs/common';
import { isStepCount, type ModelMessage, ToolLoopAgent } from 'ai';
import { AGENT_FALLBACK } from '../../../constants/agent-messages.js';
import {
  HISTORY_LIMIT,
  INTAKE_MAX_OUTPUT_TOKENS,
  INTAKE_MAX_STEPS,
  INTAKE_TIMEOUT_MS,
} from '../../../constants/agent.js';
import {
  INTAKE_PROMPT_VERSION,
  intakePrompt,
} from '../../../constants/prompts/intake.js';
import { ModelRegistry } from '../../../integrations/ai/model-registry.js';
import type { TracedRun } from '../../../integrations/tracing/tracing.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { CaseQueriesService } from '../../cases/services/case-queries.service.js';
import { ConversationsService } from '../../cases/services/conversations.service.js';
import { PolicyService } from '../../policy/services/policy.service.js';
import { AgentRunsService } from './agent-runs.service.js';
import {
  type IntakeContext,
  IntakeToolsService,
} from './intake-tools.service.js';

/**
 * Runs one turn of the intake conversation. It knows nothing about HTTP, voice or WhatsApp: it
 * reads the saved history, works through its tools and emits events. Every channel uses it.
 */
@Injectable()
export class IntakeAgentService {
  private readonly logger = new Logger(IntakeAgentService.name);

  constructor(
    private readonly models: ModelRegistry,
    private readonly tools: IntakeToolsService,
    private readonly runs: AgentRunsService,
    private readonly conversations: ConversationsService,
    private readonly queries: CaseQueriesService,
    private readonly policy: PolicyService,
    private readonly prisma: PrismaService,
  ) {}

  /** Always resolves with something to tell the citizen, even when the model fails. */
  async run(runId: string, ctx: IntakeContext): Promise<string> {
    let text = '';
    const say = (delta: string) => {
      text += delta;
      ctx.emit({ type: 'text', delta });
    };
    try {
      await this.runs.traced(runId, turnOf(ctx), async () => {
        const toolsUsed: string[] = [];
        for await (const delta of this.stream(runId, ctx, toolsUsed)) {
          say(delta);
        }
        return { toolsUsed, replied: text.trim() !== '' };
      });
      if (!text.trim()) throw new EmptyReplyError();
      await this.runs.finish(runId, null);
    } catch (error) {
      const name = error instanceof Error ? error.name : 'UnknownError';
      this.logger.error(`Intake run ${runId} failed: ${name}`);
      say(`${text ? '\n\n' : ''}${AGENT_FALLBACK[ctx.language]}`);
      await this.runs.finish(runId, name);
    }
    return text.trim();
  }

  private async *stream(
    runId: string,
    ctx: IntakeContext,
    toolsUsed: string[],
  ): AsyncGenerator<string> {
    const model = this.models.language('main');
    if (!model) throw new NoModelError();
    let sequence = 0;
    const agent = new ToolLoopAgent({
      id: 'intake',
      model,
      instructions: await this.instructions(ctx),
      tools: this.tools.create(ctx),
      stopWhen: isStepCount(INTAKE_MAX_STEPS),
      maxOutputTokens: INTAKE_MAX_OUTPUT_TOKENS,
      // Keep complaint text out of the provider's stored history.
      providerOptions: { openai: { store: false } },
      telemetry: {
        functionId: 'intake',
        recordInputs: false,
        recordOutputs: false,
      },
      // The last step must be an answer, not another tool call.
      prepareStep: ({ stepNumber }) =>
        stepNumber === INTAKE_MAX_STEPS - 1 ? { toolChoice: 'none' } : {},
      onStepEnd: async (step) => {
        const tools = step.toolCalls.map((call) => call.toolName);
        toolsUsed.push(...tools);
        await this.runs.recordStep(runId, sequence++, {
          agent: 'INTAKE',
          model: step.model.modelId,
          input: { prompt: INTAKE_PROMPT_VERSION },
          tools,
          inputTokens: step.usage.inputTokens,
          outputTokens: step.usage.outputTokens,
        });
      },
    });
    const result = await agent.stream({
      messages: toModelMessages(
        await this.conversations.messages(ctx.viewer, ctx.conversationId),
      ),
      timeout: INTAKE_TIMEOUT_MS,
    });
    let said = false;
    let newPart = false;
    for await (const part of result.stream) {
      if (part.type === 'text-start') newPart = said;
      if (part.type === 'text-delta' && part.text) {
        // The model may speak before and after a tool call. Without a gap the sentences run together.
        yield newPart ? `\n\n${part.text}` : part.text;
        newPart = false;
        said = true;
      }
      if (part.type === 'error') throw toError(part.error);
      if (part.type === 'abort') throw new TimeoutError();
    }
  }

  private async instructions(ctx: IntakeContext) {
    const [rules, departments, draft] = await Promise.all([
      this.policy.activeRules(),
      this.prisma.department.findMany({
        select: { jurisdictionMapping: true },
      }),
      this.queries.findDraft(ctx.viewer, ctx.conversationId),
    ]);
    return intakePrompt({
      style: ctx.style,
      onlyLanguage: ctx.onlyLanguage ?? null,
      signedIn: ctx.viewer.actor !== undefined,
      categories: rules
        .list()
        .map(
          (row) => `- ${row.categoryId}: ${row.category}, ${row.subcategory}`,
        ),
      talukas: [...new Set(departments.flatMap((d) => d.jurisdictionMapping))],
      draft: draft
        ? JSON.stringify({
            description: draft.description,
            category: draft.category?.subcategory,
            taluka: draft.taluka,
            locality: draft.locality,
            answers: draft.answers,
            files: draft.attachments.length,
            missing: draft.missingBasics,
            openQuestions: draft.openQuestions.map((q) => q.fieldId),
          })
        : null,
    });
  }
}

/** One message of the citizen and everything done to answer it. */
const turnOf = (ctx: IntakeContext): TracedRun => ({
  name: `Intake Agent · ${ctx.style}`,
  type: 'agent',
  sessionId: ctx.conversationId,
  tags: ['INTAKE', ctx.style],
  input: {
    from: 'the citizen',
    channel: ctx.style,
    language: ctx.language,
    signedIn: ctx.viewer.actor !== undefined,
  },
});

const toModelMessages = (messages: ChatMessage[]): ModelMessage[] =>
  messages
    .slice(-HISTORY_LIMIT)
    .flatMap(({ role, content }) =>
      content
        ? [{ role: role === 'CITIZEN' ? 'user' : 'assistant', content }]
        : [],
    );

const toError = (error: unknown) =>
  error instanceof Error ? error : new Error('Model stream failed');

class NoModelError extends Error {
  override name = 'NoModelError';
}
class EmptyReplyError extends Error {
  override name = 'EmptyReplyError';
}
class TimeoutError extends Error {
  override name = 'TimeoutError';
}
