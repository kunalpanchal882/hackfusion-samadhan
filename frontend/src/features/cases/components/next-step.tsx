import type { CaseDepartment, CaseSummary } from "@hackfusion/shared";
import { fill, joinNames } from "@/lib/i18n/language";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";

/** Who has the complaint now and what they will do, in one sentence. */
export async function NextStep({
  item,
  departments = [],
  className,
}: {
  item: CaseSummary;
  /** When known, only departments that really started count as working. */
  departments?: CaseDepartment[];
  className?: string;
}) {
  const { text, language } = await getText();
  const working = departments.filter(({ progress }) => progress === "IN_PROGRESS");
  const moved =
    item.status === "IN_PROGRESS" &&
    departments.length > 0 &&
    departments.every(({ progress }) => progress === "NOT_STARTED" || progress === "WAITING");
  const names = (working.length > 0 ? working : [item.department]).flatMap((department) =>
    department ? [policyText(department.name, language)] : [],
  );
  const sentence =
    item.status === "IN_PROGRESS" && !departments.length && item.department
      ? text.common.workingLead
      : item.status === "IN_PROGRESS" && names.length > 1
        ? text.cases.severalWorking
        : text.cases.next[moved ? "ASSIGNED" : item.status];
  return (
    <p className={className}>
      {fill(sentence, {
        department: joinNames(names, language) || text.cases.theDepartment,
      })}
    </p>
  );
}
