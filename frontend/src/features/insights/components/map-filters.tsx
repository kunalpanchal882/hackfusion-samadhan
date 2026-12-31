import { FilterSelect } from "@/components/forms/filter-select";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";
import { getDepartments, MAP_STATES, type MapQuery } from "../queries";
import { MapDateRange } from "./map-date-range";

export async function MapFilters({ query }: { query: MapQuery }) {
  const [{ text, language }, departments] = await Promise.all([getText(), getDepartments()]);
  const { map, admin } = text.staff;
  return (
    <div className="grid grid-cols-[2fr_3fr] gap-2 sm:grid-cols-2 rounded-2xl bg-card p-3 shadow-soft lg:grid-cols-[minmax(9rem,12rem)_minmax(12rem,18rem)_minmax(0,1fr)]">
      <FilterSelect
        compact label={map.filter} name="state" empty={map.allProblems}
        value={query.state === "all" ? "" : query.state}
        options={MAP_STATES.filter((state) => state !== "all").map((state) => ({
          value: state, label: map.states[state],
        }))}
      />
      <FilterSelect
        compact label={admin.department} name="departmentId"
        empty={map.allDepartments} value={query.departmentId}
        options={departments.map(({ id, name }) => ({
          value: id, label: policyText(name, language),
        }))}
      />
      <div className="col-span-2 min-w-0 lg:col-span-1 lg:justify-self-end">
        <MapDateRange from={query.from} to={query.to} />
      </div>
    </div>
  );
}
