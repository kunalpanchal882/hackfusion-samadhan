import { UsersIcon } from "lucide-react";
import { EmptyPanel } from "@/components/empty-panel";
import { FilterSelect } from "@/components/forms/filter-select";
import { FilterPills } from "@/components/filter-pills";
import { LinkButton } from "@/components/link-button";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";
import { getDepartments, listStaff, type PeopleQuery, STAFF_ROLES } from "../queries";
import { AddPerson } from "./add-person";
import { FindPerson } from "./find-person";
import { PersonRow } from "./person-row";

export async function PeopleList({
  query,
  ownId,
}: {
  query: PeopleQuery;
  ownId: string;
}) {
  const [{ text, language }, { items, nextCursor }, departments] = await Promise.all([
    getText(),
    listStaff(query),
    getDepartments(),
  ]);
  const { admin, map, roles } = text.staff;
  const { role, departmentId, search } = query;
  const kept = { ...(departmentId && { departmentId }), ...(search && { search }) };
  const options = departments.map(({ id, name }) => ({
    value: id,
    label: policyText(name, language),
  }));
  const departmentOf = (id: string | null) =>
    options.find(({ value }) => value === id)?.label ?? admin.noDepartment;
  return (
    <div className="grid grid-cols-1 gap-6">
      <div className="grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto]">
        <FindPerson key={search} search={search} />
        <FilterSelect
          label={admin.department}
          name="departmentId"
          empty={map.allDepartments}
          value={departmentId}
          options={options}
        />
        <AddPerson departments={options} />
      </div>
      <FilterPills
        label={admin.role}
        pills={STAFF_ROLES.map((value) => ({
          href: { pathname: "/admin/people", query: { ...kept, role: value } },
          label: roles[value],
          active: value === role,
        }))}
      />
      {items.length === 0 && <EmptyPanel Icon={UsersIcon} title={admin.noneFound} />}
      <ul className="divide-y">
        {items.map((person) => (
          <PersonRow
            key={person.id}
            person={{ ...person, role }}
            department={departmentOf(person.departmentId)}
            departments={options}
            isSelf={person.id === ownId}
          />
        ))}
      </ul>
      {nextCursor && (
        <LinkButton
          href={{ pathname: "/admin/people", query: { ...kept, role, cursor: nextCursor } }}
          variant="outline"
          className="justify-self-start"
        >
          {text.common.more}
        </LinkButton>
      )}
    </div>
  );
}
