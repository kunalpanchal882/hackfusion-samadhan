import type { CaseDetail, CaseSummary } from '@hackfusion/shared';
import { redact } from '../common/redact.js';
import type { Prisma } from '../generated/prisma/client.js';
import { findUnanswered, type PolicyRules } from '../policy/policy-rules.js';
import { isFinished } from '../tasks/case-support.js';

const person = { select: { id: true, name: true, role: true } } as const;

export const summaryInclude = {
  category: { select: { id: true, category: true, subcategory: true } },
  department: { select: { id: true, name: true } },
} satisfies Prisma.GrievanceInclude;

export const detailInclude = {
  ...summaryInclude,
  assignee: person,
  escalationOwner: person,
  attachments: { orderBy: { createdAt: 'asc' } },
  resolutions: { orderBy: { resolvedAt: 'desc' }, take: 1 },
  identity: {
    select: {
      conversation: {
        select: { citizen: { select: { name: true, phone: true } } },
      },
    },
  },
} satisfies Prisma.GrievanceInclude;

type SummaryRecord = Prisma.GrievanceGetPayload<{
  include: typeof summaryInclude;
}>;
type DetailRecord = Prisma.GrievanceGetPayload<{
  include: typeof detailInclude;
}>;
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

/** Contains no complaint text or identity, so it is safe for lists. */
export function toSummary(item: SummaryRecord, now: Date): CaseSummary {
  const deadline = item.escalationDueAt ?? item.dueAt;
  return {
    id: item.id,
    reference: item.reference,
    status: item.status,
    category: item.category,
    taluka: item.taluka,
    locality: item.locality,
    department: item.department,
    priority: item.priority,
    submittedAt: item.submittedAt?.toISOString() ?? null,
    dueAt: item.dueAt?.toISOString() ?? null,
    overdue: !isFinished(item.status) && deadline !== null && deadline < now,
  };
}

export function toDetail(
  item: DetailRecord,
  rules: PolicyRules,
  isStaff: boolean,
  now: Date,
): CaseDetail {
  const identityProtected = item.sensitive || item.identityHiding;
  const answers = item.answers as Answers;
  const questions = item.categoryId
    ? (rules.find(item.categoryId, item.taluka)?.questions ?? [])
    : [];
  const open = isFinished(item.status)
    ? []
    : findUnanswered(questions, answers);
  const hide = isStaff && identityProtected;
  const citizen = item.identity?.conversation.citizen;
  const [resolution] = item.resolutions;
  return {
    ...toSummary(item, now),
    draftVersion: item.draftVersion,
    description:
      hide && item.description ? redact(item.description) : item.description,
    affectedPopulation: item.affectedPopulation,
    answers: hide
      ? Object.fromEntries(
          Object.entries(answers).map(([field, answer]) => [
            field,
            typeof answer === 'string' ? redact(answer) : answer,
          ]),
        )
      : answers,
    missingBasics: missingBasics(item),
    openQuestions: questions
      .filter((question) => open.includes(question.fieldId))
      .map(({ fieldId, prompt, type, min, max, options }) => ({
        fieldId,
        prompt,
        type,
        min,
        max,
        options,
      })),
    identityProtected,
    escalationLevel: item.escalationLevel,
    escalationDueAt: item.escalationDueAt?.toISOString() ?? null,
    resolution: resolution
      ? {
          id: resolution.id,
          description: resolution.description,
          resolvedAt: resolution.resolvedAt.toISOString(),
          response: resolution.response,
        }
      : null,
    attachments: item.attachments.map((file) => ({
      id: file.id,
      purpose: file.purpose,
      taskId: file.taskId,
      mimeType: file.mimeType,
      sizeBytes: Number(file.sizeBytes),
      createdAt: file.createdAt.toISOString(),
    })),
    staff: isStaff
      ? {
          citizen: hide || !citizen ? null : citizen,
          officer: item.assignee,
          escalationOwner: item.escalationOwner,
          reviewRequired: item.reviewRequired,
          evidenceMode: item.evidenceMode,
          attentionReason: item.attentionReason,
        }
      : null,
  };
}
