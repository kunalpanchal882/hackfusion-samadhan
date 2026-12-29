import { MIN_SETTLED_PRECEDENTS } from '../../../constants/triage.js';
import type { EffectivePolicy } from '../../policy/domain/policy-rules.js';
import type { Assessment } from './assessment.js';

export interface GateDecision {
  automatic: boolean;
  /** The first rule that stopped it, or the rule that allowed it. Shown to staff. */
  rule: string;
}

/**
 * Decides whether a case may get an automatic answer. Plain code, never a model. Anything missing
 * or uncertain means a person decides.
 */
export function decide(input: {
  policy: EffectivePolicy | null;
  threshold: number | null;
  assessment: Assessment | null;
  possibleDuplicates: number;
  settledPrecedents: number;
}): GateDecision {
  const { policy, threshold, assessment } = input;
  const stop = (rule: string): GateDecision => ({ automatic: false, rule });
  if (!policy) return stop('The category is not in the active policy');
  if (policy.identityProtected) return stop('The case is protected');
  if (!policy.category.autoResolutionAllowed) {
    return stop('The policy does not allow automatic answers here');
  }
  if (policy.reviewRequired) return stop('A local rule requires review');
  if (policy.category.evidenceMode) {
    return stop('The policy requires evidence from an officer');
  }
  if (!assessment) return stop('No assessment is available');
  if (assessment.sensitive) return stop('The text looks sensitive');
  if (assessment.embeddedInstructions) {
    return stop('The text contains instructions to the system');
  }
  if (!assessment.categoryFits) return stop('The category may be wrong');
  if (assessment.needsSiteVisit) return stop('Someone must visit the place');
  if (assessment.otherWork.length > 0) {
    return stop('Another department may be needed');
  }
  if (threshold === null) return stop('No confidence limit is set');
  if (!(assessment.confidence >= threshold && assessment.confidence <= 1)) {
    return stop(`Confidence is below ${threshold}`);
  }
  if (input.possibleDuplicates > 0) {
    return stop('A similar recent report needs a check');
  }
  if (input.settledPrecedents < MIN_SETTLED_PRECEDENTS) {
    return stop('Too few similar settled cases');
  }
  return {
    automatic: true,
    rule: 'Routine request with enough settled examples',
  };
}
