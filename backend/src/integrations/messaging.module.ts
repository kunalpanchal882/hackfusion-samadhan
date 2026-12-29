import { Global, Module } from '@nestjs/common';
import { ENV } from '../config/config.module.js';
import type { Env } from '../config/env.js';
import {
  EmailJsSender,
  EmailSender,
  MockEmailSender,
} from './email/email.sender.js';
import {
  DisabledWhatsAppSender,
  MockWhatsAppSender,
  WhatsAppSender,
} from './whatsapp/whatsapp.sender.js';
import { MockSmsSender, SmsSender, TwilioSmsSender } from './sms/sms.sender.js';

@Global()
@Module({
  providers: [
    {
      provide: SmsSender,
      inject: [ENV],
      useFactory: (env: Env) =>
        env.SMS_DRIVER === 'twilio'
          ? new TwilioSmsSender(env)
          : new MockSmsSender(),
    },
    {
      provide: EmailSender,
      inject: [ENV],
      useFactory: (env: Env) =>
        env.EMAIL_DRIVER === 'emailjs'
          ? new EmailJsSender(env)
          : new MockEmailSender(),
    },
    {
      provide: WhatsAppSender,
      inject: [ENV],
      useFactory: (env: Env) =>
        env.WHATSAPP_DRIVER === 'mock'
          ? new MockWhatsAppSender()
          : new DisabledWhatsAppSender(),
    },
  ],
  exports: [SmsSender, EmailSender, WhatsAppSender],
})
export class MessagingModule {}
