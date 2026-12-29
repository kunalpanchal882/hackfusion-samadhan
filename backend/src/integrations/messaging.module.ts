import { Global, Module } from '@nestjs/common';
import { ENV } from '../config/config.module.js';
import { CryptoService } from '../common/crypto.service.js';
import type { Env } from '../config/env.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  EmailJsSender,
  EmailSender,
  MockEmailSender,
} from './email/email.sender.js';
import { BaileysWhatsApp } from './whatsapp/baileys-whatsapp.js';
import { SessionStore } from './whatsapp/session-store.js';
import { SingleHolder } from './whatsapp/single-holder.js';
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
      inject: [ENV, PrismaService, CryptoService],
      useFactory: (env: Env, prisma: PrismaService, crypto: CryptoService) => {
        switch (env.WHATSAPP_DRIVER) {
          case 'baileys':
            return new BaileysWhatsApp(
              new SessionStore(prisma, crypto),
              new SingleHolder(env.DATABASE_URL),
            );
          case 'mock':
            return new MockWhatsAppSender();
          case 'off':
            return new DisabledWhatsAppSender();
        }
      },
    },
  ],
  exports: [SmsSender, EmailSender, WhatsAppSender],
})
export class MessagingModule {}
