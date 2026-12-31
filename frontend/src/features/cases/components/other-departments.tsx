import type { CaseSummary } from "@hackfusion/shared";
import { fill } from "@/lib/i18n/language";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";

const SHOWN = 2;

/** Who else works on a case in a list. The lead stays the lead even without a task of its own. */
export async function OtherDepartments({ item }: { item: CaseSummary }) {
  const others = item.departments.filter(({ id }) => id !== item.department?.id);
  if (others.length === 0) return null;
  const { text, language } = await getText();
  const names = others.slice(0, SHOWN).map(({ name }) => policyText(name, language)).join(", ");
  const hidden = others.length - SHOWN;
  return (
    <span className="block text-sm text-muted-foreground">
      {fill(text.cases.alsoDepartments, { names })}
      {hidden > 0 && " " + fill(text.cases.moreDepartments, { count: String(hidden) })}
    </span>
  );
}
