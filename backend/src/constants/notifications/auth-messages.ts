import type { Language } from '@hackfusion/shared';

const OTP_SMS: Record<Language, (code: string) => string> = {
  EN: (code) =>
    `${code} is your Samadhan sign-in code. It expires in 5 minutes. Do not share it.`,
  HI: (code) =>
    `${code} आपका समाधान साइन-इन कोड है। यह 5 मिनट में समाप्त होगा। इसे किसी से साझा न करें।`,
  MR: (code) =>
    `${code} हा तुमचा समाधान साइन-इन कोड आहे. तो 5 मिनिटांत संपेल. तो कोणालाही सांगू नका.`,
};

export const otpSms = (language: Language, code: string) =>
  OTP_SMS[language](code);

export const passwordResetEmail = (link: string) => ({
  subject: 'Reset your Samadhan password',
  message: `Use this link to choose a new password. It works once and expires in 30 minutes.\n\n${link}\n\nIf you did not ask for this, ignore this email.`,
});

export const staffInviteEmail = (link: string) => ({
  subject: 'Your Samadhan staff account',
  message: `An administrator created a staff account for you. Use this link to set your password. It works once and expires in 72 hours.\n\n${link}`,
});

export const confirmEmail = (link: string) => ({
  subject: 'Confirm your email for Samadhan updates',
  message: `Use this link to confirm your email address. It works once and expires in 24 hours.\n\n${link}\n\nIf you did not ask for this, ignore this email.`,
});
