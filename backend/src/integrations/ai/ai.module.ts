import { Global, Module } from '@nestjs/common';
import { SarvamSpeechProvider } from '../speech/sarvam-speech.provider.js';
import { SpeechProvider } from '../speech/speech.provider.js';
import { LiveVoiceProvider } from '../live-voice/live-voice.provider.js';
import { OpenAiLiveProvider } from '../live-voice/openai-live.provider.js';
import { ModelRegistry } from './model-registry.js';

@Global()
@Module({
  providers: [
    ModelRegistry,
    { provide: LiveVoiceProvider, useClass: OpenAiLiveProvider },
    { provide: SpeechProvider, useClass: SarvamSpeechProvider },
  ],
  exports: [ModelRegistry, LiveVoiceProvider, SpeechProvider],
})
export class AiModule {}
