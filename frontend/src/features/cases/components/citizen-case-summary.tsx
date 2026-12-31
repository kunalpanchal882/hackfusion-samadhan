import type { CaseSummary } from "@hackfusion/shared";
import { CasePhoto } from "@/components/case-photo";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";
import { DepartmentNames } from "@/components/department-names";

export async function CitizenCaseSummary({ item, showPhoto }: { item: CaseSummary; showPhoto?: boolean }) {
  const { text, language } = await getText();
  const title = item.category ? policyText(item.category.subcategory, language) : text.cases.untitled;
  const place = [item.locality, item.taluka && policyText(item.taluka, language)].filter(Boolean).join(", ");
  return (
    <span className="flex min-w-0 items-start gap-2.5">
      {showPhoto && (
        <span className="relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-brand-tint">
          <CasePhoto item={item} />
        </span>
      )}
      <span className="grid min-w-0 gap-0.5 wrap-anywhere">
        <span className="font-semibold leading-snug text-link">{title}</span>
        {place && <span className="text-xs text-muted-foreground">{place}</span>}
        <DepartmentNames item={item} className="text-xs text-muted-foreground" />
        {item.reference && <span className="text-xs text-muted-foreground tabular-nums">{item.reference}</span>}
      </span>
    </span>
  );
}
