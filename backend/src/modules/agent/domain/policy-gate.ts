import { MIN_SETTLED_PRECEDENTS } from '../../../constants/triage.js';
import type { EffectivePolicy } from '../../policy/domain/policy-rules.js';
import type { Assessment } from './assessment.js';

export interface GateCheck {
  check: string;
  found: string;
  passed: boolean;
}

export interface GateDecision {
  automatic: boolean;
  /** The first rule that stopped it, or the rule that allowed it. Shown to staff. */
  rule: string;
  /** Everything that was looked at, so the decision can be explained. */
  checks: GateCheck[];
}

interface GateInput {
  policy: EffectivePolicy | null;
  threshold: number | null;
  assessment: Assessment | null;
  possibleDuplicates: number;
  settledPrecedents: number;
}

/** A check with the rule that staff see when it stops the case. */
type Rule = GateCheck & { stop: string };

/**
 * Decides whether a case may get an automatic answer. Plain code, never a model. Anything missing
 * or uncertain means a person decides.
 */
export function decide(input: GateInput): GateDecision {
  const rules = [
    ...policyRules(input.policy),
    ...assessmentRules(input),
    ...evidenceRules(input),
  ];
  const stopped = rules.find((rule) => !rule.passed);
  return {
    automatic: !stopped,
    rule: stopped?.stop ?? 'Routine request with enough settled examples',
    checks: rules.map(({ check, found, passed }) => ({ check, found, passed })),
  };
}

function policyRules(policy: EffectivePolicy | null): Rule[] {
  const known: Rule = {
    check: 'The category is in the active policy',
    found: yesNo(policy !== null),
    passed: policy !== null,
    stop: 'The category is not in the active policy',
  };
  if (!policy) return [known];
  const { category, identityProtected, reviewRequired } = policy;
  return [
    known,
    {
      check: 'The category is not sensitive or identity-hiding',
      found: identityProtected ? 'protected' : 'not protected',
      passed: !identityProtected,
      stop: 'The case is protected',
    },
    {
      check: 'The category master allows automatic answers',
      found: yesNo(category.autoResolutionAllowed),
      passed: category.autoResolutionAllowed,
      stop: 'The policy does not allow automatic answers here',
    },
    {
      check: 'No local rule asks for a review',
      found: reviewRequired ? 'review required' : 'none',
      passed: !reviewRequired,
      stop: 'A local rule requires review',
    },
    {
      check: 'No evidence from an officer is needed',
      found: category.evidenceMode ?? 'none needed',
      passed: !category.evidenceMode,
      stop: 'The policy requires evidence from an officer',
    },
  ];
}

function assessmentRules({ assessment, threshold }: GateInput): Rule[] {
  const known: Rule = {
    check: 'The text was assessed',
    found: yesNo(assessment !== null),
    passed: assessment !== null,
    stop: 'No assessment is available',
  };
  if (!assessment) return [known];
  const { confidence, otherWork } = assessment;
  return [
    known,
    {
      check: 'The text does not look sensitive',
      found: assessment.sensitive ? 'looks sensitive' : 'not sensitive',
      passed: !assessment.sensitive,
      stop: 'The text looks sensitive',
    },
    {
      check: 'The text does not try to instruct the system',
      found: assessment.embeddedInstructions ? 'instructions found' : 'none',
      passed: !assessment.embeddedInstructions,
      stop: 'The text contains instructions to the system',
    },
    {
      check: 'The category fits the text',
      found: yesNo(assessment.categoryFits),
      passed: assessment.categoryFits,
      stop: 'The category may be wrong',
    },
    {
      check: 'Nobody has to visit the place',
      found: assessment.needsSiteVisit ? 'visit needed' : 'no visit needed',
      passed: !assessment.needsSiteVisit,
      stop: 'Someone must visit the place',
    },
    {
      check: 'No other department is needed',
      found: `${otherWork.length} other job(s)`,
      passed: otherWork.length === 0,
      stop: 'Another department may be needed',
    },
    {
      check: 'The confidence meets the limit of the category',
      found: `${confidence}, limit ${threshold ?? 'not set'}`,
      passed: threshold !== null && confidence >= threshold && confidence <= 1,
      stop:
        threshold === null
          ? 'No confidence limit is set'
          : `Confidence is below ${threshold}`,
    },
  ];
}

const evidenceRules = (input: GateInput): Rule[] => [
  {
    check: 'No similar recent report is open',
    found: `${input.possibleDuplicates} possible duplicate(s)`,
    passed: input.possibleDuplicates === 0,
    stop: 'A similar recent report needs a check',
  },
  {
    check: `At least ${MIN_SETTLED_PRECEDENTS} similar settled cases have an answer`,
    found: `${input.settledPrecedents} found`,
    passed: input.settledPrecedents >= MIN_SETTLED_PRECEDENTS,
    stop: 'Too few similar settled cases',
  },
];

const yesNo = (value: boolean) => (value ? 'yes' : 'no');
