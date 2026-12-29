import { Global, Module } from '@nestjs/common';
import { LiveVoiceProvider } from '../live-voice/live-voice.provider.js';
import { OpenAiLiveProvider } from '../live-voice/openai-live.provider.js';
import { ModelRegistry } from './model-registry.js';

@Global()
@Module({
  providers: [
    ModelRegistry,
    { provide: LiveVoiceProvider, useClass: OpenAiLiveProvider },
  ],
  exports: [ModelRegistry, LiveVoiceProvider],
})
export class AiModule {}
