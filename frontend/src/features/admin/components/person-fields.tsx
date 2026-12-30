"use client";

import { type StaffRole, staffRoleSchema, type User } from "@hackfusion/shared";
import { useState } from "react";
import type { Option } from "@/components/forms/choice";
import { SelectField } from "@/components/forms/select-field";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useText } from "@/lib/i18n/text-provider";

const HAS_DEPARTMENT: StaffRole[] = ["OFFICER", "SUPERVISOR"];

/** Name, role and department. Senior officers and admins work across departments. */
export function PersonFields({
  person,
  departments,
}: {
  person?: Pick<User, "name" | "departmentId"> & { role: StaffRole };
  departments: Option[];
}) {
  const { text } = useText();
  const { admin, roles } = text.staff;
  const [role, setRole] = useState<StaffRole>(person?.role ?? "OFFICER");
  return (
    <>
      <Field>
        <FieldLabel htmlFor="person-name">{admin.name}</FieldLabel>
        <Input
          id="person-name"
          name="name"
          required
          maxLength={100}
          defaultValue={person?.name ?? ""}
        />
      </Field>
      <SelectField
        label={admin.role}
        name="role"
        value={role}
        onValueChange={(value) => setRole(staffRoleSchema.parse(value))}
        options={staffRoleSchema.options.map((value) => ({ value, label: roles[value] }))}
      />
      {HAS_DEPARTMENT.includes(role) && (
        <SelectField
          label={admin.department}
          name="departmentId"
          required
          empty={text.common.choose}
          defaultValue={person?.departmentId ?? ""}
          options={departments}
        />
      )}
    </>
  );
}

export const readPerson = (form: FormData) => ({
  name: String(form.get("name")),
  role: staffRoleSchema.parse(form.get("role")),
  departmentId: form.has("departmentId") ? String(form.get("departmentId")) : null,
});
