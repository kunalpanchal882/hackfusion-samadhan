import type { StaffRole } from "@hackfusion/shared";
import { UsersIcon } from "lucide-react";
import { EmptyPanel } from "@/components/empty-panel";
import { FilterPills } from "@/components/filter-pills";
import { LinkButton } from "@/components/link-button";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";
import { getDepartments, listStaff, STAFF_ROLES } from "../queries";
import { AddPerson } from "./add-person";
import { PersonActions } from "./person-actions";

export async function PeopleList({
  role,
  ownId,
  cursor,
}: {
  role: StaffRole;
  ownId: string;
  cursor?: string;
}) {
  const [{ text, language }, { items, nextCursor }, departments] = await Promise.all([
    getText(),
    listStaff(role, cursor),
    getDepartments(),
  ]);
  const { admin, roles } = text.staff;
  const options = departments.map(({ id, name }) => ({
    value: id,
    label: policyText(name, language),
  }));
  const departmentOf = (id: string | null) =>
    options.find(({ value }) => value === id)?.label ?? admin.noDepartment;
  return (
    <div className="grid grid-cols-1 gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <h1 className="text-3xl font-bold">{admin.peopleTitle}</h1>
        <AddPerson departments={options} />
      </div>
      <FilterPills
        label={admin.role}
        pills={STAFF_ROLES.map((value) => ({
          href: { pathname: "/admin/people", query: { role: value } },
          label: roles[value],
          active: value === role,
        }))}
      />
      {items.length === 0 && <EmptyPanel Icon={UsersIcon} title={text.staff.today.none} />}
      <ul className="divide-y">
        {items.map(({ id, name, email, departmentId, disabled }) => (
          <li key={id} className="flex flex-wrap items-center gap-4 py-4">
            <span
              className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary text-lg font-semibold text-primary-foreground"
              aria-hidden="true"
            >
              {(name ?? email ?? "•").charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0 flex-1 basis-56">
              <h2 className="font-semibold">
                {name ?? email}
                {disabled && (
                  <span className="ml-2 rounded-full bg-secondary px-2.5 py-1 text-xs">
                    {admin.disabled}
                  </span>
                )}
              </h2>
              <p className="text-sm break-words text-muted-foreground">
                {email} · {departmentOf(departmentId)}
              </p>
            </div>
            <PersonActions
              person={{ id, name, departmentId, disabled, role }}
              departments={options}
              isSelf={id === ownId}
            />
          </li>
        ))}
      </ul>
      {nextCursor && (
        <LinkButton
          href={{ pathname: "/admin/people", query: { role, cursor: nextCursor } }}
          variant="outline"
          className="justify-self-start"
        >
          {text.common.more}
        </LinkButton>
      )}
    </div>
  );
}
