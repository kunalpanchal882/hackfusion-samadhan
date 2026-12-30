import type { Language } from '@hackfusion/shared';
import type { EmailContent } from '../../integrations/email/email-content.js';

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

/** An email that asks for one click and is not about a complaint. */
const actionEmail = (
  language: Language,
  url: string,
  text: { subject: string; body: string; button: string; footer: string },
): EmailContent => ({
  language,
  tone: 'info',
  subject: text.subject,
  body: text.body,
  next: null,
  facts: [],
  button: { text: text.button, url },
  footer: text.footer,
});

export const passwordResetEmail = (link: string) =>
  actionEmail('EN', link, {
    subject: 'Reset your Samadhan password',
    body: 'Choose a new password with the button below. The link works once and expires in 30 minutes.',
    button: 'Choose a new password',
    footer: 'If you did not ask for this, ignore this email.',
  });

export const staffInviteEmail = (link: string) =>
  actionEmail('EN', link, {
    subject: 'Your Samadhan staff account',
    body: 'An administrator created a staff account for you. Set your password to start. The link works once and expires in 72 hours.',
    button: 'Set your password',
    footer: 'If you do not expect this, ignore this email.',
  });

const CONFIRM_EMAIL = {
  EN: {
    subject: 'Confirm your email for Samadhan updates',
    body: 'Confirm your email address to get updates about your complaints here. The link works once and expires in 24 hours.',
    button: 'Confirm my email',
    footer: 'If you did not ask for this, ignore this email.',
  },
  HI: {
    subject: 'समाधान सूचनाओं के लिए अपने ईमेल की पुष्टि करें',
    body: 'अपनी शिकायतों की सूचनाएँ यहाँ पाने के लिए अपने ईमेल की पुष्टि करें। लिंक एक ही बार काम करेगा और 24 घंटे में समाप्त होगा।',
    button: 'मेरे ईमेल की पुष्टि करें',
    footer: 'यदि आपने यह नहीं माँगा था, तो इस ईमेल को अनदेखा करें।',
  },
  MR: {
    subject: 'समाधान सूचनांसाठी तुमच्या ईमेलची पुष्टी करा',
    body: 'तुमच्या तक्रारींच्या सूचना इथे मिळवण्यासाठी तुमच्या ईमेलची पुष्टी करा. लिंक एकदाच चालेल आणि 24 तासांत संपेल.',
    button: 'माझ्या ईमेलची पुष्टी करा',
    footer: 'तुम्ही हे मागितले नसेल, तर या ईमेलकडे दुर्लक्ष करा.',
  },
};

export const confirmEmail = (language: Language, link: string) =>
  actionEmail(language, link, CONFIRM_EMAIL[language]);
