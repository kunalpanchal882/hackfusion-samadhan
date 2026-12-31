import type { CaseSummary } from "@hackfusion/shared";
import { LinkedReports } from "@/components/linked-reports";
import { StatusBadge } from "@/components/status-badge";
import { DueDate, isRunning } from "./due-date";

/** The other cases of a problem, each with its deadline, or its state when none is running. */
export function LinkedCases({ cases }: { cases: CaseSummary[] }) {
  return (
    <LinkedReports
      reports={cases.map((item) => ({
        key: item.id,
        caseId: item.id,
        reference: item.reference,
        info: isRunning(item) ? <DueDate item={item} /> : <StatusBadge status={item.status} forStaff />,
      }))}
    />
  );
}
