import type { Route } from "next";
import { FilterPills } from "@/components/filter-pills";
import { getText } from "@/lib/i18n/server";
import type { CaseFilter } from "../queries";

export async function CaseFilters({
  base,
  filters,
  active,
  taluka,
}: {
  base: Route;
  filters: readonly CaseFilter[];
  active: CaseFilter;
  /** Kept when the filter changes. */
  taluka?: string;
}) {
  const { text } = await getText();
  return (
    <FilterPills
      label={text.cases.title}
      pills={filters.map((filter) => ({
        href: { pathname: base, query: { filter, ...(taluka && { taluka }) } },
        label: text.cases.filters[filter],
        active: filter === active,
      }))}
    />
  );
}
