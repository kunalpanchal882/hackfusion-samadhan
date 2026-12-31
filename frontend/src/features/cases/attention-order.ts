import type { CaseStatus } from "@hackfusion/shared";

// Keep the server's order within each group and leave pagination cursors untouched.
const rank = (status: CaseStatus) => {
  if (status === "RESOLVED") return 0;
  if (status === "DRAFT") return 1;
  if (status === "CLOSED" || status === "CANCELLED") return 3;
  return 2;
};

export function attentionFirst<T extends { status: CaseStatus }>(items: T[]): T[] {
  return items.toSorted((a, b) => rank(a.status) - rank(b.status));
}
