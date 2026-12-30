/** What was written and chosen on the home page, on its way to the report page. */
export interface PendingReport {
  /** The conversation it is meant for, so it never lands in another one. */
  chat: string;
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

/** The citizen chose to go on with an older conversation instead. */
export function moveReport(chat: string) {
  if (pending) pending = { ...pending, chat };
}

/** Hands it over once. */
export function takeReport(chat: string): PendingReport | null {
  if (pending?.chat !== chat) return null;
  const report = pending;
  pending = null;
  return report;
}
