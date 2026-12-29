import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { AppModule } from '../src/app.module.js';
import {
  type EmailMessage,
  EmailSender,
} from '../src/integrations/email/email.sender.js';
import {
  type SmsMessage,
  SmsSender,
} from '../src/integrations/sms/sms.sender.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { setupApp } from '../src/setup-app.js';

/** The real app with only the outgoing SMS and email providers replaced. */
export async function createTestApp() {
  const sms: SmsMessage[] = [];
  const emails: EmailMessage[] = [];
  const failing = { sms: false };
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(SmsSender)
    .useValue({
      send: (message: SmsMessage) => {
        if (failing.sms) return Promise.reject(new Error('provider down'));
        sms.push(message);
        return Promise.resolve({ providerMessageId: 'test' });
      },
    })
    .overrideProvider(EmailSender)
    .useValue({
      send: (message: EmailMessage) => {
        emails.push(message);
        return Promise.resolve();
      },
    })
    .compile();
  const app = module.createNestApplication<NestExpressApplication>();
  setupApp(app);
  await app.init();
  return { app, sms, emails, failing, prisma: app.get(PrismaService) };
}
