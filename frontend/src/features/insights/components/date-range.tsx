"use client";

import { DateField } from "@/components/forms/date-field";
import { useFilter } from "@/hooks/use-filter";
import { useText } from "@/lib/i18n/text-provider";

/** Two dates that filter the page as soon as one is chosen. */
export function DateRange({ from, to }: { from?: string; to?: string }) {
  const { reports } = useText().text.staff;
  const setFilter = useFilter();
  // The page stays while the address changes. The keys make each field follow the address.
  return (
    <>
      <DateField
        key={`from-${from}`}
        label={reports.from}
        name="from"
        defaultValue={from}
        clearable
        onChoose={(value) => setFilter("from", value)}
      />
      <DateField
        key={`to-${to}`}
        label={reports.to}
        name="to"
        defaultValue={to}
        clearable
        onChoose={(value) => setFilter("to", value)}
      />
    </>
  );
}
