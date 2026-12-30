import { createAnthropic } from '@ai-sdk/anthropic';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { createOpenAI } from '@ai-sdk/openai';
import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  defaultSettingsMiddleware,
  type EmbeddingModel,
  type LanguageModel,
  type TranscriptionModel,
  wrapLanguageModel,
} from 'ai';
import { ENV } from '../../config/config.module.js';
import type { Env } from '../../config/env.js';

/** `main` talks to people and calls tools. `fast` handles short, structured jobs. */
export type ModelRole = 'main' | 'fast';

export const EMBEDDING_MODEL = 'gemini-embedding-2';
const TRANSCRIPTION_MODEL = 'gpt-4o-transcribe';
export const EMBEDDING_DIMENSIONS = 1536;

/** The one place that knows which provider and model are in use. */
@Injectable()
export class ModelRegistry {
  private readonly logger = new Logger(ModelRegistry.name);

  constructor(@Inject(ENV) private readonly env: Env) {
    if (!this.language('main')) {
      this.logger.warn(
        `No key for ${env.AGENT_PROVIDER}. The assistant will give a fixed reply, and people will review every case.`,
      );
    }
  }

  /** Null when the provider has no key. Callers must have a path that works without a model. */
  language(role: ModelRole): LanguageModel | null {
    const { env } = this;
    if (role === 'fast') return this.provider(env.AGENT_FAST_MODEL);
    const model = this.provider(env.AGENT_MODEL);
    return (
      model &&
      wrapLanguageModel({
        model,
        middleware: defaultSettingsMiddleware({
          settings: { reasoning: env.AGENT_REASONING },
        }),
      })
    );
  }

  private provider(name: string) {
    const { env } = this;
    switch (env.AGENT_PROVIDER) {
      case 'openai':
        return env.OPENAI_API_KEY
          ? createOpenAI({ apiKey: env.OPENAI_API_KEY })(name)
          : null;
      case 'anthropic':
        return env.ANTHROPIC_API_KEY
          ? createAnthropic({ apiKey: env.ANTHROPIC_API_KEY })(name)
          : null;
      case 'google':
        return env.GEMINI_API_KEY
          ? createGoogleGenerativeAI({ apiKey: env.GEMINI_API_KEY })(name)
          : null;
    }
  }

  /** Turns voice notes into text. Null without an OpenAI key. */
  transcription(): TranscriptionModel | null {
    return this.env.OPENAI_API_KEY
      ? createOpenAI({ apiKey: this.env.OPENAI_API_KEY }).transcription(
          TRANSCRIPTION_MODEL,
        )
      : null;
  }

  /** Always Gemini, because past and new cases must use the same embedding model. */
  embedding(): EmbeddingModel | null {
    return this.env.GEMINI_API_KEY
      ? createGoogleGenerativeAI({
          apiKey: this.env.GEMINI_API_KEY,
        }).embedding(EMBEDDING_MODEL)
      : null;
  }
}
