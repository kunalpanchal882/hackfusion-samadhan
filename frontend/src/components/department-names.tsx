import type { CaseSummary } from "@hackfusion/shared";
import { joinNames } from "@/lib/i18n/language";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";
import { involvedDepartments } from "@/lib/involved";

/** Everyone who works on a case, by name. */
export async function DepartmentNames({ item, className }: { item: CaseSummary; className?: string }) {
  const { language } = await getText();
  const names = involvedDepartments(item).map(({ name }) => policyText(name, language));
  if (names.length === 0) return null;
  return <span className={className}>{joinNames(names, language)}</span>;
}
