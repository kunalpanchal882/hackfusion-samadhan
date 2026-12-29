"use client";

import type { StaffRole, User } from "@hackfusion/shared";
import { ActionButton } from "@/components/forms/action-button";
import { ActionDialog, QUIET_BUTTON } from "@/components/forms/action-dialog";
import type { Option } from "@/components/forms/select-field";
import { useText } from "@/lib/i18n/text-provider";
import { updateStaff } from "../actions";
import { PersonFields, readPerson } from "./person-fields";

export function PersonActions({
  person,
  departments,
  isSelf,
}: {
  person: Pick<User, "id" | "name" | "departmentId" | "disabled"> & { role: StaffRole };
  departments: Option[];
  /** Nobody can disable their own account. */
  isSelf: boolean;
}) {
  const { text } = useText();
  const { admin } = text.staff;
  return (
    <div className="flex flex-wrap items-center gap-1">
      <ActionDialog
        label={text.common.edit}
        title={admin.editPerson}
        submitLabel={text.common.save}
        button={{ variant: "outline", size: "compact" }}
        onSubmit={(form) => {
          const { role, ...changes } = readPerson(form);
          // The API refuses any role in a change to your own account.
          return updateStaff(person.id, { ...changes, ...(role !== person.role && { role }) });
        }}
      >
        <PersonFields person={person} departments={departments} />
      </ActionDialog>
      {!isSelf && (
        <ActionButton
          label={person.disabled ? admin.enable : admin.disable}
          {...QUIET_BUTTON}
          action={() => updateStaff(person.id, { disabled: !person.disabled })}
        />
      )}
    </div>
  );
}
