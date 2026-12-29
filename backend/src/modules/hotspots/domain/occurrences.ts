import { MIN_OCCURRENCES, QUIET_DAYS } from '../../../constants/hotspots.js';

const DAY_MS = 86_400_000;

export interface Report {
  id: string;
  source: 'past' | 'live';
  category: string;
  categoryId: string;
  reportedAt: Date;
  /** Null while the problem is still open. */
  repairedAt: Date | null;
  incidentId: string | null;
}

export interface Occurrence {
  startedAt: Date;
  repairedAt: Date | null;
  reports: Report[];
}

export interface RecurrenceCheck {
  recurring: boolean;
  reason: string;
  occurrences: Occurrence[];
}

/**
 * Separates a problem that came back from many reports of one problem. A new occurrence starts
 * only when the last one was repaired and the place then stayed quiet for a while.
 */
export function checkRecurrence(reports: Report[]): RecurrenceCheck {
  const occurrences = groupByOccurrence(reports);
  const count = occurrences.length;
  const recurring = count >= MIN_OCCURRENCES;
  return { recurring, occurrences, reason: explain(reports.length, count) };
}

function explain(reports: number, occurrences: number): string {
  if (occurrences === 0) return 'There are no reports for this place.';
  if (occurrences >= MIN_OCCURRENCES) {
    return `The problem returned ${occurrences} times. Each time it was repaired and then stayed quiet for at least ${QUIET_DAYS} days.`;
  }
  if (occurrences === 1) {
    return reports === 1
      ? 'There is only one report.'
      : `All ${reports} reports describe one occurrence, because they came before it was repaired or soon after.`;
  }
  return `There are ${occurrences} separate occurrences. ${MIN_OCCURRENCES} are needed before calling it recurring.`;
}

function groupByOccurrence(reports: Report[]): Occurrence[] {
  const ordered = [...reports].sort(
    (a, b) => a.reportedAt.getTime() - b.reportedAt.getTime(),
  );
  const result: Occurrence[] = [];
  for (const report of ordered) {
    // An officer already said that these belong together.
    const known = report.incidentId
      ? result.find((o) =>
          o.reports.some((r) => r.incidentId === report.incidentId),
        )
      : undefined;
    const last = result.at(-1);
    const target =
      known ?? (last && !isSettled(last, report.reportedAt) ? last : undefined);
    if (target) add(target, report);
    else {
      result.push({
        startedAt: report.reportedAt,
        repairedAt: report.repairedAt,
        reports: [report],
      });
    }
  }
  return result;
}

function isSettled(occurrence: Occurrence, at: Date): boolean {
  if (!occurrence.repairedAt) return false;
  const lastActivity = Math.max(
    occurrence.repairedAt.getTime(),
    ...occurrence.reports.map((report) => report.reportedAt.getTime()),
  );
  return at.getTime() - lastActivity >= QUIET_DAYS * DAY_MS;
}

/** One open report keeps the whole occurrence open. */
function add(occurrence: Occurrence, report: Report) {
  occurrence.reports.push(report);
  occurrence.repairedAt =
    occurrence.repairedAt && report.repairedAt
      ? new Date(
          Math.max(
            occurrence.repairedAt.getTime(),
            report.repairedAt.getTime(),
          ),
        )
      : null;
}
