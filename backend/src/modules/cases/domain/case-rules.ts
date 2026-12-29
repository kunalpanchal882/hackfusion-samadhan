import type { CaseDetail } from '@hackfusion/shared';
import {
  dueAt,
  type EffectivePolicy,
  type PolicyRules,
} from '../../policy/domain/policy-rules.js';

export type Answers = CaseDetail['answers'];

export function missingBasics(item: {
  description: string | null;
  categoryId: string | null;
  taluka: string | null;
}): CaseDetail['missingBasics'] {
  const missing: CaseDetail['missingBasics'] = [];
  if ((item.description?.length ?? 0) < 10) missing.push('description');
  if (!item.categoryId) missing.push('categoryId');
  if (!item.taluka) missing.push('taluka');
  return missing;
}

export const policyTerms = (
  rules: PolicyRules,
  policy: EffectivePolicy,
  submittedAt: Date,
) => ({
  policyVersionId: rules.versionId,
  slaDays: policy.slaDays,
  dueAt: dueAt(submittedAt, policy.slaDays),
  evidenceMode: policy.category.evidenceMode,
  autoResolutionAllowed: policy.category.autoResolutionAllowed,
});

export const awaitReply = (missingDetails: string[], now: Date) => ({
  missingDetails,
  replyRequestedAt: missingDetails.length > 0 ? now : null,
  replyReminders: 0,
});

/** Keeps earlier answers and ignores fields the category does not ask about. */
export function mergeAnswers(
  current: Answers,
  incoming: Answers,
  questions: { fieldId: string }[],
): Answers {
  const known = new Set(questions.map((question) => question.fieldId));
  return {
    ...current,
    ...Object.fromEntries(
      Object.entries(incoming).filter(([field]) => known.has(field)),
    ),
  };
}
