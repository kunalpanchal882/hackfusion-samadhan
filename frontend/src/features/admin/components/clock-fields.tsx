"use client";

import { DateField } from "@/components/forms/date-field";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { todayInIndia } from "@/lib/i18n/language";
import { useText } from "@/lib/i18n/text-provider";

/** The new date and time of the demo clock. Starts with today, so the date is never empty. */
export function ClockFields() {
  const { admin } = useText().text.staff;
  return (
    <>
      <DateField label={admin.newDate} name="date" defaultValue={todayInIndia()} />
      <Field>
        <FieldLabel htmlFor="clock-time">{admin.newTime}</FieldLabel>
        <Input
          id="clock-time"
          name="time"
          type="time"
          required
          defaultValue="10:00"
          // Typed in place. The browser's own list of times would ignore our theme.
          className="appearance-none [&::-webkit-calendar-picker-indicator]:hidden"
        />
      </Field>
    </>
  );
}

/** The fields have no time zone. Everyone here works in Indian time. */
export const readClock = (form: FormData) =>
  `${form.get("date")}T${form.get("time")}:00+05:30`;
