import Form from "next/form";
import { FilterPills } from "@/components/filter-pills";
import { SelectField } from "@/components/forms/select-field";
import { Button } from "@/components/ui/button";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";
import { defined, getDepartments, MAP_STATES, type MapQuery } from "../queries";
import { DateRange } from "./date-range";

export async function MapFilters({ query }: { query: MapQuery }) {
  const [{ text, language }, departments] = await Promise.all([getText(), getDepartments()]);
  const { map, reports, admin } = text.staff;
  return (
    <div className="grid grid-cols-1 gap-5">
      <FilterPills
        label={map.filter}
        pills={MAP_STATES.map((state) => ({
          href: { pathname: "/work/map", query: defined({ ...query, state }) },
          label: map.states[state],
          active: state === query.state,
        }))}
      />
      <Form
        action="/work/map"
        className="grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_auto]"
      >
        <input type="hidden" name="state" value={query.state} />
        <SelectField
          // The page stays while the address changes, and this keeps its first value.
          key={query.departmentId}
          label={admin.department}
          name="departmentId"
          empty={map.allDepartments}
          defaultValue={query.departmentId ?? ""}
          options={departments.map(({ id, name }) => ({
            value: id,
            label: policyText(name, language),
          }))}
        />
        <DateRange from={query.from} to={query.to} />
        <Button type="submit" variant="outline" size="lg">
          {reports.apply}
        </Button>
      </Form>
    </div>
  );
}
