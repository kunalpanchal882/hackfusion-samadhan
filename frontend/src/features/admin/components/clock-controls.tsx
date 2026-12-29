"use client";

import { ActionButton } from "@/components/forms/action-button";
import { ActionDialog, QUIET_BUTTON } from "@/components/forms/action-dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useText } from "@/lib/i18n/text-provider";
import { setClock } from "../actions";

export function ClockControls({ simulated }: { simulated: boolean }) {
  const { admin } = useText().text.staff;
  return (
    <>
      <ActionDialog
        label={admin.setClock}
        description={admin.clockText}
        button={{ variant: "outline", size: "compact" }}
        // The field has no time zone. Everyone here works in Indian time.
        onSubmit={(form) => setClock(`${form.get("now")}:00+05:30`)}
      >
        <Field>
          <FieldLabel htmlFor="now">{admin.newTime}</FieldLabel>
          <Input id="now" name="now" type="datetime-local" required />
        </Field>
      </ActionDialog>
      {simulated && (
        <ActionButton label={admin.realTime} {...QUIET_BUTTON} action={() => setClock(null)} />
      )}
    </>
  );
}
