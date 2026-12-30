"use client";

import type { Option } from "@/components/forms/choice";
import { SelectField } from "@/components/forms/select-field";
import { useFilter } from "@/hooks/use-filter";

/** A dropdown that filters the page as soon as something is chosen. */
export function FilterSelect({
  label,
  name,
  empty,
  value = "",
  options,
}: {
  label: string;
  /** Of the filter in the address. */
  name: string;
  empty: string;
  value?: string;
  options: Option[];
}) {
  const setFilter = useFilter();
  return (
    <SelectField
      label={label}
      empty={empty}
      value={value}
      options={options}
      onValueChange={(next) => setFilter(name, next)}
    />
  );
}
