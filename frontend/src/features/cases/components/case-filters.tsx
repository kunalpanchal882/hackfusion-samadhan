import { FilterSelect } from "@/components/forms/filter-select";
import { getText } from "@/lib/i18n/server";
import { type CaseFilter, STAFF_FILTERS } from "../queries";

export async function CaseFilters({ active }: { active: CaseFilter }) {
  const { text } = await getText();
  return (
    <FilterSelect
      compact
      label={text.cases.statusHeading}
      name="filter"
      reset={["case"]}
      value={active}
      options={STAFF_FILTERS.map((value) => ({
        value,
        label: value === "resolved" ? text.staff.case.toConfirm : text.cases.filters[value],
      }))}
    />
  );
}
