import type { CaseSummary } from "@hackfusion/shared";
import { fill } from "@/lib/i18n/language";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";

/** Who has the complaint now and what they will do, in one sentence. */
export async function NextStep({
  item,
  className,
}: {
  item: CaseSummary;
  className?: string;
}) {
  const { text, language } = await getText();
  const department = item.department
    ? policyText(item.department.name, language)
    : text.cases.theDepartment;
  return (
    <p className={className}>{fill(text.cases.next[item.status], { department })}</p>
  );
}
