import { Global, Module } from '@nestjs/common';
import { ENV } from '../config/config.module.js';
import type { Env } from '../config/env.js';
import {
  EmailJsSender,
  EmailSender,
  MockEmailSender,
} from './email/email.sender.js';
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
  ],
  exports: [SmsSender, EmailSender],
})
export class MessagingModule {}
