import type {
  GroupedReport,
  Incident,
  MatchedReport,
} from '@hackfusion/shared';
import { redact } from '../../../common/redact.js';
import type { Grievance, Prisma } from '../../../generated/prisma/client.js';
import type { Actor } from '../../auth/decorators/actor.js';
import { isFinished } from '../../case-core/case-status.js';
import { dueState } from '../../case-core/due-state.js';
import { blockerOf } from '../domain/group-rules.js';

export const incidentInclude = {
  grievances: {
    orderBy: { submittedAt: 'asc' },
    include: { tasks: { select: { departmentId: true } } },
  },
} satisfies Prisma.IncidentInclude;

type IncidentRecord = Prisma.IncidentGetPayload<{
  include: typeof incidentInclude;
}>;

export const toReport = (item: Grievance): MatchedReport => ({
  id: item.id,
  reference: item.reference,
  status: item.status,
  description: item.description && redact(item.description),
  taluka: item.taluka,
  locality: item.locality,
  submittedAt: item.submittedAt?.toISOString() ?? null,
  incidentId: item.incidentId,
});

export const toIncident = (
  item: IncidentRecord,
  actor: Actor,
  now: Date,
): Incident => ({
  id: item.id,
  summary: item.summary,
  taluka: item.taluka,
  locality: item.locality,
  startedAt: item.startedAt.toISOString(),
  reports: item.grievances.map((report) => toGrouped(report, actor, now)),
});

function toGrouped(
  report: IncidentRecord['grievances'][number],
  actor: Actor,
  now: Date,
): GroupedReport {
  const { description: _description, ...rest } = toReport(report);
  const open = !isFinished(report.status);
  return {
    ...rest,
    dueAt: report.dueAt?.toISOString() ?? null,
    overdue: dueState(open ? report.dueAt : null, now).overdue,
    canOpen:
      actor.role === 'SENIOR_OFFICER' ||
      [report, ...report.tasks].some(
        ({ departmentId }) => departmentId === actor.departmentId,
      ),
    canFinish: open && blockerOf(actor, report) === null,
  };
}
