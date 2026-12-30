import type { CaseDetail } from '@hackfusion/shared';
import type { PolicyRules } from '../../policy/domain/policy-rules.js';
import type { Assessment } from './assessment.js';
import type { GateDecision } from './policy-gate.js';
import type { DuplicateScore, Forecast } from './similarity.js';

/*
 * What a trace shows of each step. Traces leave this server and may be shown to judges, so every
 * field is listed here on purpose. Never add free text, names, numbers or exact places.
 */

/** Two decimals. Longer numbers look like phone numbers to the filter for contact details. */
const score = (value: number) => Math.round(value * 100) / 100;

export function categoryName(rules: PolicyRules, id: string | null) {
  const row = rules.list().find(({ categoryId }) => categoryId === id);
  return row ? `${row.categoryId}: ${row.category}, ${row.subcategory}` : id;
}

/** What the policy answers to the intake agent after each change to a draft. */
export const draftView = (draft: CaseDetail) => ({
  ...(draft.identityProtected
    ? { category: 'Protected, not shown' }
    : {
        category:
          draft.category &&
          `${draft.category.id}: ${draft.category.subcategory}`,
        taluka: draft.taluka,
      }),
  stillMissing: draft.missingBasics,
  questionsToAsk: draft.openQuestions.map(({ fieldId }) => fieldId),
  veryUrgent: draft.veryUrgent,
  readyForTheCitizenToConfirm: draft.readyToSubmit,
});

export const precedentsView = (
  found: {
    id: string;
    categoryId: string;
    sameCategory: boolean;
    similarity: number;
    status: string;
    resolutionText: string | null;
  }[],
  rules: PolicyRules,
) => ({
  found: found.length,
  cases: found.map((item, index) => ({
    rank: index + 1,
    id: item.id,
    similarity: score(item.similarity),
    category: categoryName(rules, item.categoryId),
    sameCategory: item.sameCategory,
    status: item.status,
    hasAnswer: Boolean(item.resolutionText),
  })),
});

export const forecastView = (found: Forecast | null) =>
  found
    ? {
        chanceOfMissingTheDeadline: score(found.breachProbability),
        basedOnSettledCases: found.sampleSize,
        supervisorWarned: found.atRisk,
      }
    : { forecast: 'Too few settled cases of this category' };

export const assessmentView = (found: Assessment | null, rules: PolicyRules) =>
  found
    ? {
        categoryFits: found.categoryFits,
        betterCategory: categoryName(rules, found.betterCategoryId),
        confidence: score(found.confidence),
        looksSensitive: found.sensitive,
        needsSiteVisit: found.needsSiteVisit,
        triesToInstructTheSystem: found.embeddedInstructions,
        severity: found.severity,
        urgency: found.urgency,
        sentiment: found.sentiment,
        otherDepartmentsNeeded: found.otherWork.map((work) => ({
          category: categoryName(rules, work.categoryId),
          priority: work.priority,
          waitsForMain: work.waitsForMain,
        })),
      }
    : { assessed: false, why: 'No model is set up' };

export const duplicatesView = (
  compared: number,
  matches: { id: string; score: DuplicateScore }[],
) => ({
  compared,
  possibleDuplicates: matches.map((match) => ({
    caseId: match.id,
    total: score(match.score.combined),
    sameMeaning: score(match.score.meaning),
    samePlace: match.score.place,
    hoursApart: Math.round(match.score.minutesApart / 60),
  })),
});

/** The answer to "why". The first stopped check decides, and the others are shown too. */
export const gateView = ({ automatic, rule, checks }: GateDecision) => ({
  automaticAnswer: automatic ? 'APPROVED' : 'REJECTED',
  why: rule,
  checks: checks.map(
    ({ check, found, passed }) =>
      `${passed ? 'PASSED' : 'STOPPED'} · ${check} · ${found}`,
  ),
});
