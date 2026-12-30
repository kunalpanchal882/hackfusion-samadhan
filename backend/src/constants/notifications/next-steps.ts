import type { Language } from '@hackfusion/shared';
import type { Tone } from '../../integrations/email/email-content.js';
import type { CITIZEN_MESSAGES } from './citizen-messages.js';
import type { Topic } from './topics.js';

type Step = Record<Language, string>;
type CitizenTopic = keyof typeof CITIZEN_MESSAGES;

const FOLLOW: Step = {
  EN: 'You do not need to do anything. We tell you when something changes.',
  HI: 'आपको कुछ नहीं करना है। कुछ बदलने पर हम आपको बताएँगे।',
  MR: 'तुम्हाला काहीही करायचे नाही. काही बदलल्यास आम्ही कळवू.',
};
const READ: Step = {
  EN: 'Open your complaint to read it.',
  HI: 'पढ़ने के लिए अपनी शिकायत खोलें।',
  MR: 'वाचण्यासाठी तुमची तक्रार उघडा.',
};
const ANSWER: Step = {
  EN: 'Open your complaint and answer the questions. It helps the officer start sooner.',
  HI: 'अपनी शिकायत खोलें और प्रश्नों के उत्तर दें। इससे अधिकारी जल्दी काम शुरू कर सकेंगे।',
  MR: 'तुमची तक्रार उघडा आणि प्रश्नांची उत्तरे द्या. त्यामुळे अधिकारी लवकर काम सुरू करू शकतील.',
};
const CONFIRM: Step = {
  EN: 'Look at the place. Then accept the fix, or say that the problem continues.',
  HI: 'जगह देख लें। फिर काम स्वीकार करें, या बताएँ कि समस्या बनी हुई है।',
  MR: 'ती जागा पाहा. मग काम मान्य करा, किंवा समस्या कायम असल्याचे सांगा.',
};

/** One sentence after an update in WhatsApp and email. SMS stays short and leaves it out. */
export const NEXT_STEPS: Partial<Record<Topic, Step>> = {
  'case.registered': FOLLOW,
  'case.in-review': FOLLOW,
  'case.reviewed': FOLLOW,
  'case.started': FOLLOW,
  'case.department-added': FOLLOW,
  'case.department-finished': FOLLOW,
  'case.officer-changed': FOLLOW,
  'case.moved': FOLLOW,
  'case.deadline': FOLLOW,
  'case.escalated': FOLLOW,
  'case.reopened': FOLLOW,
  'case.progress': READ,
  'details.requested': ANSWER,
  'reminder.details': ANSWER,
  'case.resolved': CONFIRM,
  'reminder.resolution': CONFIRM,
} satisfies Partial<Record<CitizenTopic, Step>>;

export const TONES: Partial<Record<Topic, Tone>> = {
  'case.registered': 'good',
  'case.closed': 'good',
  'case.department-finished': 'good',
  'case.resolved': 'attention',
  'details.requested': 'attention',
  'reminder.details': 'attention',
  'reminder.resolution': 'attention',
  'reminder.draft': 'attention',
  'case.escalated-to-you': 'attention',
  'case.intervention': 'attention',
  'case.disputed': 'attention',
  'case.citizen-silent': 'attention',
  'case.very-urgent': 'attention',
  'draft.very-urgent': 'attention',
  'transfer.loop': 'attention',
  'plan.answer-needed': 'attention',
  'plan.disputed': 'attention',
  'senior-officer.missing': 'attention',
  'whatsapp.unlinked': 'attention',
};
