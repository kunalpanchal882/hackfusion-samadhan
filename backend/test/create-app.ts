import { randomUUID } from 'node:crypto';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import type { EmbeddingModel, LanguageModel, TranscriptionModel } from 'ai';
import { AppModule } from '../src/app.module.js';
import {
  type EmailMessage,
  EmailSender,
} from '../src/integrations/email/email.sender.js';
import {
  type SmsMessage,
  SmsSender,
} from '../src/integrations/sms/sms.sender.js';
import { WhatsAppSender } from '../src/integrations/whatsapp/whatsapp.sender.js';
import { ModelRegistry } from '../src/integrations/ai/model-registry.js';
import { LiveVoiceProvider } from '../src/integrations/live-voice/live-voice.provider.js';
import { SpeechProvider } from '../src/integrations/speech/speech.provider.js';
import { FakeSpeech } from './fake-speech.js';
import { FakeWhatsApp } from './fake-whatsapp.js';
import { FakeLiveVoice } from './fake-live-voice.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { setupApp } from '../src/setup-app.js';

/** The real app with only the outgoing SMS and email providers replaced. */
export async function createTestApp() {
  const model: { current: LanguageModel | null } = { current: null };
  const embedding: { current: EmbeddingModel | null } = { current: null };
  const live = new FakeLiveVoice();
  const speech = new FakeSpeech();
  const sms: SmsMessage[] = [];
  const emails: EmailMessage[] = [];
  const whatsapp = new FakeWhatsApp();
  const transcription: { current: TranscriptionModel | null } = {
    current: null,
  };
  const failing = { sms: false };
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(SmsSender)
    .useValue({
      send: (message: SmsMessage) => {
        if (failing.sms) return Promise.reject(new Error('provider down'));
        sms.push(message);
        return Promise.resolve({ providerMessageId: randomUUID() });
      },
    })
    .overrideProvider(EmailSender)
    .useValue({
      send: (message: EmailMessage) => {
        emails.push(message);
        return Promise.resolve();
      },
    })
    .overrideProvider(ModelRegistry)
    .useValue({
      language: () => model.current,
      embedding: () => embedding.current,
      transcription: () => transcription.current,
    })
    .overrideProvider(LiveVoiceProvider)
    .useValue(live)
    .overrideProvider(SpeechProvider)
    .useValue(speech)
    .overrideProvider(WhatsAppSender)
    .useValue(whatsapp)
    .compile();
  const app = module.createNestApplication<NestExpressApplication>();
  setupApp(app);
  await app.init();
  return {
    app,
    model,
    embedding,
    live,
    speech,
    sms,
    emails,
    whatsapp,
    whatsapps: whatsapp.sent,
    transcription,
    failing,
    prisma: app.get(PrismaService),
  };
}
