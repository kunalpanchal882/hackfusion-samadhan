import type { Performance } from '@hackfusion/shared';

const HOUR_MS = 3_600_000;

export interface MeasuredCase {
  status: string;
  submittedAt: Date;
  dueAt: Date | null;
  escalationLevel: string;
  /** Oldest first. */
  resolutions: { resolvedAt: Date; response: string | null }[];
}

/**
 * The deadline counts against the first fix that the citizen did not dispute. An early fix that
 * did not hold is not a success.
 */
export function measure(cases: MeasuredCase[], now: Date): Performance {
  let onTime = 0;
  let judged = 0;
  let disputed = 0;
  const hours: number[] = [];
  let open = 0;
  let overdue = 0;
  for (const item of cases) {
    if (item.resolutions.some((r) => r.response === 'DISPUTE')) disputed++;
    const lasting = item.resolutions.find((r) => r.response !== 'DISPUTE');
    const finished = lasting && ['RESOLVED', 'CLOSED'].includes(item.status);
    if (finished) {
      judged++;
      if (item.dueAt && lasting.resolvedAt <= item.dueAt) onTime++;
      hours.push(
        (lasting.resolvedAt.getTime() - item.submittedAt.getTime()) / HOUR_MS,
      );
    } else {
      open++;
      if (item.dueAt && item.dueAt < now) {
        overdue++;
        judged++;
      }
    }
  }
  return {
    submitted: cases.length,
    open,
    overdue,
    finished: hours.length,
    escalated: cases.filter((c) => c.escalationLevel !== 'OFFICER').length,
    disputed,
    /** Open cases before their deadline are left out: they are neither late nor on time. */
    onTimeShare: judged > 0 ? onTime / judged : null,
    medianHoursToFix: median(hours),
  };
}

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = sorted.length / 2;
  const result =
    sorted.length % 2 === 1
      ? sorted[Math.floor(middle)]
      : (sorted[middle - 1] + sorted[middle]) / 2;
  return Math.round(result * 10) / 10;
}
