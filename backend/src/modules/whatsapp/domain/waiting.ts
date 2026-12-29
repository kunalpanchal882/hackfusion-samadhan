/** Something we sent that a number can answer. */
export type Waiting = {
  /** Identifies our message, for people who answer with "reply". */
  messageKey: string | null;
  sentAt: Date;
  grievanceId: string;
} & (
  | { kind: 'review'; requestId: string; draftVersion: number }
  | { kind: 'resolution'; resolutionId: string; reference: string }
);

/**
 * Finds what a bare number answers, and never guesses. A quoted message is certain. Otherwise the
 * question must be newer than the last thing the assistant asked, or "2" may answer that instead.
 */
export function matchAnswer(
  waiting: Waiting[],
  quotedKey: string | null,
  assistantSpokeAt: Date | null,
): Waiting | 'unclear' | null {
  if (quotedKey) {
    return waiting.find((w) => w.messageKey === quotedKey) ?? null;
  }
  const fresh = waiting.filter(
    (w) => !assistantSpokeAt || w.sentAt >= assistantSpokeAt,
  );
  // A question and its reminder are about one complaint, so they are not ambiguous.
  const complaints = new Set(fresh.map((w) => w.grievanceId));
  if (complaints.size > 1) return 'unclear';
  return fresh[0] ?? null;
}
