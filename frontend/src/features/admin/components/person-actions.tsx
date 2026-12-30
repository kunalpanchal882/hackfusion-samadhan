"use client";

import type { StaffRole, User } from "@hackfusion/shared";
import { ActionDialog, QUIET_BUTTON } from "@/components/forms/action-dialog";
import type { Option } from "@/components/forms/choice";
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
    <div className="flex flex-wrap items-center gap-3">
      <ActionDialog
        label={text.common.edit}
        title={admin.editPerson}
        submitLabel={text.common.save}
        button={QUIET_BUTTON}
        onSubmit={(form) => {
          const { role, ...changes } = readPerson(form);
          // The API refuses any role in a change to your own account.
          return updateStaff(person.id, { ...changes, ...(role !== person.role && { role }) });
        }}
      >
        <PersonFields person={person} departments={departments} />
      </ActionDialog>
      {!isSelf && (
        <ActionDialog
          label={person.disabled ? admin.enable : admin.disable}
          title={`${person.disabled ? admin.enable : admin.disable}: ${person.name ?? ""}`}
          description={person.disabled ? admin.enableText : admin.disableText}
          submitLabel={person.disabled ? admin.enable : admin.disable}
          // Quieter than editing, and it asks first.
          button={{ variant: "ghost", size: "compact", className: "text-muted-foreground" }}
          onSubmit={() => updateStaff(person.id, { disabled: !person.disabled })}
        />
      )}
    </div>
  );
}
