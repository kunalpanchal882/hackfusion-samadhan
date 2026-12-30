import { DateField } from "@/components/forms/date-field";
import { getText } from "@/lib/i18n/server";

/** Two date fields for a filter form. */
export async function DateRange({ from, to }: { from?: string; to?: string }) {
  const { text } = await getText();
  const { reports } = text.staff;
  // The page stays while the address changes. The keys make each field follow the address.
  return (
    <>
      <DateField key={`from-${from}`} label={reports.from} name="from" defaultValue={from} clearable />
      <DateField key={`to-${to}`} label={reports.to} name="to" defaultValue={to} clearable />
    </>
  );
}
