"use client";

import { Choice, type Option } from "@/components/forms/choice";
import { SelectField } from "@/components/forms/select-field";
import { useFilter } from "@/hooks/use-filter";

/** A dropdown that filters the page as soon as something is chosen. */
export function FilterSelect({
  compact = false,
  reset,
  label,
  name,
  empty,
  value = "",
  options,
}: {
  label: string;
  /** Of the filter in the address. */
  name: string;
  empty?: string;
  compact?: boolean;
  reset?: string[];
  value?: string;
  options: Option[];
}) {
  const setFilter = useFilter();
  if (compact) {
    return (
      <Choice
        compact aria-label={label} empty={empty} value={value} options={options}
        onValueChange={(next) => setFilter(name, next, reset)}
      />
    );
  }
  return (
    <SelectField
      label={label}
      empty={empty}
      value={value}
      options={options}
      onValueChange={(next) => setFilter(name, next, reset)}
    />
  );
}
