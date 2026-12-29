import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { getText } from "@/lib/i18n/server";

/** Two date fields for a filter form. */
export async function DateRange({ from, to }: { from?: string; to?: string }) {
  const { text } = await getText();
  const { reports } = text.staff;
  return (
    <>
      <Field>
        <FieldLabel htmlFor="from">{reports.from}</FieldLabel>
        <Input id="from" name="from" type="date" defaultValue={from} />
      </Field>
      <Field>
        <FieldLabel htmlFor="to">{reports.to}</FieldLabel>
        <Input id="to" name="to" type="date" defaultValue={to} />
      </Field>
    </>
  );
}
