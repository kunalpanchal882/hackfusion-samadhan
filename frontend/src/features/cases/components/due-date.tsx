import type { CaseSummary } from "@hackfusion/shared";
import { Deadline } from "@/components/deadline";

const NOT_RUNNING = new Set(["DRAFT", "RESOLVED", "CLOSED", "CANCELLED"]);

export const isRunning = ({ dueAt, status }: CaseSummary) => dueAt !== null && !NOT_RUNNING.has(status);

/** The deadline, while one is running. */
export function DueDate({ item, className }: { item: CaseSummary; className?: string }) {
  if (!item.dueAt || NOT_RUNNING.has(item.status)) return null;
  return <Deadline dueAt={item.dueAt} overdue={item.overdue} className={className} />;
}
