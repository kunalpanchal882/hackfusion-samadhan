/** What was written and chosen on the home page, on its way to the report page. */
export interface PendingReport {
  text: string;
  files: File[];
  /** Wants to talk instead of type. */
  voice?: boolean;
}

// Kept in memory only: complaint text must not end up in an address or a log.
let pending: PendingReport | null = null;

export function keepReport(report: PendingReport) {
  pending = report;
}

/** Hands it over once. */
export function takeReport(): PendingReport | null {
  const report = pending;
  pending = null;
  return report;
}
