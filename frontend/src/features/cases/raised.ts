import type { CaseSummary } from "@hackfusion/shared";

const DONE = new Set(["RESOLVED", "CLOSED", "CANCELLED"]);

/** Who took over after a missed deadline, while the case is still open. */
export function raisedTo({
  status,
  escalationLevel,
}: Pick<CaseSummary, "status" | "escalationLevel">) {
  return escalationLevel === "OFFICER" || DONE.has(status) ? null : escalationLevel;
}
