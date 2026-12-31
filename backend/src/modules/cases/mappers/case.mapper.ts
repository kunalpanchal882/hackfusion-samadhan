import { redact } from '../../../common/redact.js';
import type { CaseDetail, CaseSummary } from '@hackfusion/shared';
import type { Prisma } from '../../../generated/prisma/client.js';
import { isFinished } from '../../case-core/case-status.js';
import { groupInclude, toGroup } from '../../case-core/case-group.js';
import { excerptOf } from '../../case-core/excerpt.js';
import { dueState } from '../../case-core/due-state.js';
import {
  findUnanswered,
  type PolicyRules,
} from '../../policy/domain/policy-rules.js';
import { VERY_URGENT } from '../../../constants/cases.js';
import { toAttachment, uploader } from './attachment.mapper.js';
import { departmentTasks, toDepartments } from './department.mapper.js';
import { causeOf } from './timeline.mapper.js';
import { type Answers, missingBasics } from '../domain/case-rules.js';

const person = { select: { id: true, name: true, role: true } } as const;

/** HEIC opens only in Safari. */
const SHOWN_IN_BROWSERS = ['image/jpeg', 'image/png', 'image/webp'];

export const summaryInclude = {
  category: { select: { id: true, category: true, subcategory: true } },
  department: { select: { id: true, name: true } },
  tasks: departmentTasks,
  incident: groupInclude,
  attachments: {
    where: { purpose: 'COMPLAINT', mimeType: { in: SHOWN_IN_BROWSERS } },
    orderBy: { createdAt: 'asc' },
    take: 1,
  },
} satisfies Prisma.GrievanceInclude;

export const detailInclude = {
  ...summaryInclude,
  assignee: person,
  escalationOwner: person,
  attachments: { orderBy: { createdAt: 'asc' }, include: uploader },
  resolutions: { orderBy: { resolvedAt: 'desc' }, take: 1 },
  escalations: {
    orderBy: { createdAt: 'desc' },
    take: 1,
    select: { trigger: true },
  },
  identity: {
    select: {
      contactName: true,
      contactPhone: true,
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

function firstPhoto({ attachments }: SummaryRecord): string | null {
  const photo = attachments.find(
    ({ purpose, mimeType }) =>
      purpose === 'COMPLAINT' && SHOWN_IN_BROWSERS.includes(mimeType),
  );
  return photo?.id ?? null;
}

/** Never contains an identity, and nothing the citizen wrote in a protected case. */
export function toSummary(
  item: SummaryRecord,
  isStaff: boolean,
  now: Date,
): CaseSummary {
  return {
    source: item.source,
    excerpt: excerptOf(item),
    id: item.id,
    reference: item.reference,
    status: item.status,
    category: item.category,
    taluka: item.taluka,
    locality: item.locality,
    department: item.department,
    departments: toDepartments(item.tasks),
    priority: item.priority,
    // Only its owner sees a draft, so its photo needs no protection.
    photoId:
      item.status !== 'DRAFT' && (item.sensitive || item.identityHiding)
        ? null
        : firstPhoto(item),
    submittedAt: item.submittedAt?.toISOString() ?? null,
    dueAt: item.dueAt?.toISOString() ?? null,
    // The promise to the citizen. Raising a case does not make it any less late.
    ...dueState(isFinished(item.status) ? null : item.dueAt, now),
    escalationLevel: item.escalationLevel,
    escalationDueAt: item.escalationDueAt?.toISOString() ?? null,
    group: isStaff ? toGroup(item.incident) : null,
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
  const policy = item.categoryId
    ? rules.find(item.categoryId, item.taluka)
    : null;
  const questions = policy?.questions ?? [];
  const open = isFinished(item.status)
    ? []
    : findUnanswered(questions, answers);
  const basics = missingBasics(item);
  const hide = isStaff && identityProtected;
  const veryUrgent = policy?.category.defaultPriority === VERY_URGENT;
  const [resolution] = item.resolutions;
  return {
    ...toSummary(item, isStaff, now),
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
    missingBasics: basics,
    readyToSubmit:
      item.status === 'DRAFT' &&
      policy !== null &&
      basics.length === 0 &&
      (open.length === 0 || veryUrgent),
    veryUrgent,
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
    // A stored draft counts as protected until it is sent. The citizen sees what will apply.
    identityProtected:
      item.status === 'DRAFT'
        ? Boolean(policy?.category.sensitive || policy?.category.identityHiding)
        : identityProtected,
    escalationCause: causeOf(item.escalations[0]),
    resolution: resolution
      ? {
          id: resolution.id,
          description: resolution.description,
          resolvedAt: resolution.resolvedAt.toISOString(),
          response: resolution.response,
        }
      : null,
    attachments: item.attachments.map(toAttachment),
    staff: isStaff ? staffView(item, hide) : null,
  };
}

/**
 * Admins follow a case but do not work on it. They get no contact details, and of a protected
 * case only its kind, place and progress.
 */
export function toOversight(detail: CaseDetail): CaseDetail {
  return {
    ...detail,
    ...(detail.identityProtected && {
      description: null,
      answers: {},
      openQuestions: [],
      resolution: null,
      attachments: [],
    }),
    staff: detail.staff && { ...detail.staff, citizen: null },
  };
}

function staffView(item: DetailRecord, hide: boolean): CaseDetail['staff'] {
  const { identity } = item;
  const citizen = identity?.conversation.citizen ?? null;
  const contact = citizen ?? {
    name: identity?.contactName ?? null,
    phone: identity?.contactPhone ?? null,
  };
  return {
    citizen: hide ? null : contact,
    phoneVerified: citizen !== null,
    officer: item.assignee,
    escalationOwner: item.escalationOwner,
    reviewRequired: item.reviewRequired,
    evidenceMode: item.evidenceMode,
    attentionReason: item.attentionReason,
  };
}
