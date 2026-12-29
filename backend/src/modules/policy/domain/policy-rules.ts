import type {
  CategoryRow,
  FieldRow,
  LocalRuleRow,
  PolicySnapshot,
} from './policy-types.js';

/** The rules for one category in one taluka, after applying any local rule. */
export interface EffectivePolicy {
  departmentId: string;
  slaDays: number;
  reviewRequired: boolean;
  identityProtected: boolean;
  usedLocalRule: boolean;
  category: CategoryRow;
  questions: FieldRow[];
}

/** Pure lookups over one snapshot. No model or database is involved. */
export class PolicyRules {
  private readonly categories: Map<string, CategoryRow>;
  private readonly localRules: Map<string, LocalRuleRow>;
  private readonly fields: Map<string, FieldRow>;

  constructor(
    readonly versionId: string,
    snapshot: PolicySnapshot,
  ) {
    this.categories = new Map(
      snapshot.categories.map((c) => [c.categoryId, c]),
    );
    this.localRules = new Map(
      snapshot.localRules.map((r) => [localKey(r.categoryId, r.taluka), r]),
    );
    this.fields = new Map(snapshot.fields.map((f) => [f.fieldId, f]));
  }

  list(): CategoryRow[] {
    return [...this.categories.values()];
  }

  /** Null when the category is not part of this version. Send that case to human review. */
  find(categoryId: string, taluka: string | null): EffectivePolicy | null {
    const category = this.categories.get(categoryId);
    if (!category) return null;
    const local = taluka
      ? this.localRules.get(localKey(categoryId, taluka))
      : undefined;
    const identityProtected = category.sensitive || category.identityHiding;
    return {
      departmentId: local?.departmentId ?? category.departmentId,
      slaDays: local?.slaDays ?? category.slaDays,
      // A local rule can add review. It can never remove a master protection.
      reviewRequired:
        identityProtected ||
        !category.autoResolutionAllowed ||
        (local?.requireReview ?? false),
      identityProtected,
      usedLocalRule: local !== undefined,
      category,
      questions: category.requiredFields.map((id) => this.fields.get(id)!),
    };
  }
}

const localKey = (categoryId: string, taluka: string) =>
  `${categoryId}\0${taluka}`;

/** IDs of required questions with a missing or invalid answer. Ask only for these. */
export function findUnanswered(
  questions: FieldRow[],
  answers: Record<string, unknown>,
): string[] {
  return questions
    .filter((question) => !isValidAnswer(question, answers[question.fieldId]))
    .map((question) => question.fieldId);
}

function isValidAnswer(question: FieldRow, answer: unknown): boolean {
  switch (question.type) {
    case 'TEXT':
      return typeof answer === 'string' && answer.trim() !== '';
    case 'INTEGER':
      return (
        Number.isInteger(answer) &&
        (answer as number) >= question.min! &&
        (answer as number) <= question.max!
      );
    case 'BOOLEAN':
      return typeof answer === 'boolean';
    case 'ENUM':
      return typeof answer === 'string' && question.options.includes(answer);
  }
}

const DAY_MS = 86_400_000;
/** India has one time zone and no daylight saving. */
const INDIA_OFFSET_MS = 5.5 * 3_600_000;

/** The calendar date in India, as YYYY-MM-DD. */
export const indiaDate = (instant: Date): string =>
  new Date(instant.getTime() + INDIA_OFFSET_MS).toISOString().slice(0, 10);

/** The end of the India calendar day that falls `slaDays` after the submission date. */
export function dueAt(submittedAt: Date, slaDays: number): Date {
  const midnight =
    Date.parse(`${indiaDate(submittedAt)}T00:00:00Z`) - INDIA_OFFSET_MS;
  return new Date(midnight + (slaDays + 1) * DAY_MS - 1);
}
