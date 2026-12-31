import { FilterSelect } from "@/components/forms/filter-select";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";

export async function TalukaFilter({ talukas, taluka }: { talukas: string[]; taluka?: string }) {
  const { text, language } = await getText();
  return (
    <FilterSelect
      compact
      label={text.staff.case.taluka}
      name="taluka"
      reset={["case"]}
      empty={text.staff.case.anyTaluka}
      value={taluka}
      options={talukas.map((value) => ({ value, label: policyText(value, language) }))}
    />
  );
}
