import { FilterPills } from "@/components/filter-pills";
import { FilterSelect } from "@/components/forms/filter-select";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";
import { defined, getDepartments, MAP_STATES, type MapQuery } from "../queries";
import { DateRange } from "./date-range";

export async function MapFilters({ query }: { query: MapQuery }) {
  const [{ text, language }, departments] = await Promise.all([getText(), getDepartments()]);
  const { map, admin } = text.staff;
  return (
    <div className="grid grid-cols-1 items-end gap-4 xl:grid-cols-[auto_1fr]">
      <FilterPills
        label={map.filter}
        pills={MAP_STATES.map((state) => ({
          href: { pathname: "/work/map", query: defined({ ...query, state }) },
          label: map.states[state],
          active: state === query.state,
        }))}
      />
      <div className="grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr]">
        <FilterSelect
          label={admin.department}
          name="departmentId"
          empty={map.allDepartments}
          value={query.departmentId}
          options={departments.map(({ id, name }) => ({
            value: id,
            label: policyText(name, language),
          }))}
        />
        <DateRange from={query.from} to={query.to} />
      </div>
    </div>
  );
}
