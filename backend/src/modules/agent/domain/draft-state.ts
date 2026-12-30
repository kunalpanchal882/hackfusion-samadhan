import type { CaseDetail } from '@hackfusion/shared';
import type { ReplyStyle } from '../../../constants/prompts/intake.js';

/** What the model needs to decide its next question. */
export const describe = (draft: CaseDetail) => ({
  missing: draft.missingBasics,
  openQuestions: questionsOf(draft),
  veryUrgent: draft.veryUrgent,
  readyForReview: draft.readyToSubmit,
});

export const questionsOf = (item: CaseDetail) =>
  item.openQuestions.map((question) => ({
    id: question.fieldId,
    question: question.prompt,
    kind: question.type.toLowerCase(),
    ...(question.options.length > 0 && { choices: question.options }),
    ...(question.min !== null && { min: question.min, max: question.max }),
  }));

const NEXT_STEP: Record<ReplyStyle, string> = {
  chat: 'Ask them to check the summary and press submit',
  whatsapp:
    'The summary with reply numbers follows your message. Only say it is coming',
  voice: 'Ask them to check the summary and press submit',
  phone:
    'The summary is read out after your message, and they answer with a key. Only say it is coming',
};

export const nextStep = (
  style: ReplyStyle,
  signedIn: boolean,
  mayConfirm: boolean,
) => {
  if (signedIn || style === 'phone') return NEXT_STEP[style];
  if (style === 'whatsapp') {
    return mayConfirm
      ? NEXT_STEP.whatsapp
      : 'The system first checks their number after your message. Only say it is coming';
  }
  return mayConfirm
    ? 'Ask them to write their mobile number beside the summary and press "Send now". No code is needed'
    : 'Ask them to verify their phone, then submit';
};
