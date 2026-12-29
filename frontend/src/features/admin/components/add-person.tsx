"use client";

import { useState } from "react";
import { ActionDialog } from "@/components/forms/action-dialog";
import type { Option } from "@/components/forms/select-field";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useText } from "@/lib/i18n/text-provider";
import { createStaff } from "../actions";
import { PersonFields, readPerson } from "./person-fields";

export function AddPerson({ departments }: { departments: Option[] }) {
  const { admin } = useText().text.staff;
  const [inviteFailed, setInviteFailed] = useState(false);
  return (
    <div className="grid justify-items-start gap-2">
      <ActionDialog
        label={admin.addPerson}
        description={admin.addPersonText}
        onSubmit={async (form) => {
          const { inviteSent } = await createStaff({
            ...readPerson(form),
            email: String(form.get("email")),
          });
          setInviteFailed(!inviteSent);
        }}
      >
        <Field>
          <FieldLabel htmlFor="person-email">{admin.email}</FieldLabel>
          <Input id="person-email" name="email" type="email" required maxLength={254} />
        </Field>
        <PersonFields departments={departments} />
      </ActionDialog>
      {inviteFailed && (
        <p role="alert" className="text-sm text-destructive">
          {admin.inviteFailed}
        </p>
      )}
    </div>
  );
}
