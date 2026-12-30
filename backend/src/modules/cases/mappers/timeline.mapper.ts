import type { EscalationCause, TimelineEntry } from '@hackfusion/shared';
import type {
  EscalationTrigger,
  Prisma,
} from '../../../generated/prisma/client.js';

export const timelineInclude = {
  department: { select: { id: true, name: true } },
} satisfies Prisma.GrievanceHistoryInclude;
type Entry = Prisma.GrievanceHistoryGetPayload<{
  include: typeof timelineInclude;
}>;

const CAUSES: Record<EscalationTrigger, EscalationCause> = {
  CITIZEN_DISPUTE: 'NOT_FIXED',
  DEADLINE_MISSED: 'LATE',
};
export const causeOf = (
  escalation: { trigger: EscalationTrigger } | undefined,
): EscalationCause | null => (escalation ? CAUSES[escalation.trigger] : null);

/** The history entry and the escalation of one change carry the same time. */
export function toTimeline(
  entries: Entry[],
  escalations: { trigger: EscalationTrigger; createdAt: Date }[],
  forStaff: boolean,
): TimelineEntry[] {
  return entries.map((entry) => ({
    at: entry.createdAt.toISOString(),
    event: entry.event,
    status: entry.status,
    department: entry.department,
    dueAt: entry.dueAt?.toISOString() ?? null,
    escalationLevel: entry.escalationLevel,
    cause:
      entry.event === 'ESCALATED'
        ? causeOf(
            escalations.find(
              ({ createdAt }) =>
                createdAt.getTime() === entry.createdAt.getTime(),
            ),
          )
        : null,
    publicUpdate: entry.publicUpdate,
    reason: forStaff ? entry.reason : null,
  }));
}
