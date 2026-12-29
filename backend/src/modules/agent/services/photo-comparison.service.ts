import { buffer } from 'node:stream/consumers';
import { Injectable } from '@nestjs/common';
import { generateText, Output } from 'ai';
import { redact } from '../../../common/redact.js';
import { EVIDENCE_MODEL_TIMEOUT_MS } from '../../../constants/evidence.js';
import {
  evidenceInstructions,
  evidencePrompt,
} from '../../../constants/prompts/evidence-check.js';
import type { Attachment } from '../../../generated/prisma/client.js';
import { ModelRegistry } from '../../../integrations/ai/model-registry.js';
import { ImageInspector } from '../../../integrations/images/image-inspector.js';
import { FileStorage } from '../../../integrations/storage/file-storage.js';
import { type Comparison, comparisonSchema } from '../domain/evidence.js';
import type { ModelResult } from './case-assessment.service.js';

/** Asks a vision model what changed between two photos. */
@Injectable()
export class PhotoComparisonService {
  constructor(
    private readonly models: ModelRegistry,
    private readonly storage: FileStorage,
    private readonly images: ImageInspector,
  ) {}

  /** Null when no model is set up. */
  async compare(
    complaint: string,
    before: Attachment,
    after: Attachment,
  ): Promise<ModelResult<Comparison> | null> {
    const model = this.models.language('main');
    if (!model) return null;
    const pictures = await Promise.all(
      [before, after].map(async ({ storageKey }) =>
        this.images.forModel(await buffer(await this.storage.read(storageKey))),
      ),
    );
    const result = await generateText({
      model,
      instructions: evidenceInstructions,
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: evidencePrompt(redact(complaint)) },
            ...pictures.map(
              (data) =>
                ({ type: 'file', data, mediaType: 'image/jpeg' }) as const,
            ),
          ],
        },
      ],
      output: Output.object({ schema: comparisonSchema }),
      abortSignal: AbortSignal.timeout(EVIDENCE_MODEL_TIMEOUT_MS),
      providerOptions: { openai: { store: false } },
      telemetry: {
        functionId: 'evidence-check',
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
