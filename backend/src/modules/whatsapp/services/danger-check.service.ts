import { Injectable, Logger } from '@nestjs/common';
import { generateText, type LanguageModel, Output } from 'ai';
import { z } from 'zod';
import { dangerInstructions } from '../../../constants/prompts/danger.js';
import { DANGER_CHECK_TIMEOUT_MS } from '../../../constants/whatsapp.js';
import { ModelRegistry } from '../../../integrations/ai/model-registry.js';
import { traceStep } from '../../../integrations/tracing/tracing.js';
import { soundsDangerous } from '../domain/danger.js';

const answerSchema = z.object({ danger: z.boolean() });

/** Finds a first message about danger, so that nobody in danger has to give their name first. */
@Injectable()
export class DangerCheckService {
  private readonly logger = new Logger(DangerCheckService.name);

  constructor(private readonly models: ModelRegistry) {}

  /** The words decide at once. The model only looks at what they do not know. */
  async check(text: string): Promise<boolean> {
    if (soundsDangerous(text)) return true;
    const model = this.models.language('fast');
    if (!model) return false;
    try {
      const { output } = await traceStep(
        { name: 'Danger check of a first message', type: 'guardrail' },
        () => this.ask(model, text),
        (result) => result.output,
      );
      return output.danger;
    } catch (error) {
      const name = error instanceof Error ? error.name : 'UnknownError';
      this.logger.warn(`Danger check failed: ${name}`);
      return false;
    }
  }

  private ask(model: LanguageModel, text: string) {
    return generateText({
      model,
      instructions: dangerInstructions,
      prompt: text.slice(0, 1000),
      output: Output.object({ schema: answerSchema }),
      abortSignal: AbortSignal.timeout(DANGER_CHECK_TIMEOUT_MS),
      maxRetries: 0,
      providerOptions: { openai: { store: false } },
      telemetry: {
        functionId: 'danger-check',
        recordInputs: false,
        recordOutputs: false,
      },
    });
  }
}
