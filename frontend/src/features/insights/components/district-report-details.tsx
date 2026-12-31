import type { OfficerWorkload, PerformanceReport } from "@hackfusion/shared";
import { UsersIcon } from "lucide-react";
import { FilterSelect } from "@/components/forms/filter-select";
import { MoreDetails } from "@/components/more-details";
import { WorkloadTable } from "@/components/workload-table";
import { fill } from "@/lib/i18n/language";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";
import { getDepartments } from "../queries";
import { PerformanceTable } from "./performance-table";
import { ReportTabs } from "./report-tabs";

const VISIBLE_OFFICERS = 6;

export async function DistrictReportDetails({ report, workload, department }: {
  report: PerformanceReport;
  workload: OfficerWorkload[];
  department: string | string[] | undefined;
}) {
  const [{ text, language }, departments] = await Promise.all([
    getText(),
    workload.length ? getDepartments() : [],
  ]);
  const { admin, reports, today, map } = text.staff;
  const tabs = ([
    ["department", text.cases.department, report.byDepartment],
    ["category", text.staff.case.category, report.byCategory],
    ["taluka", text.staff.case.taluka, report.byTaluka],
  ] as const).filter(([, , rows]) => rows.length).map(([id, label, rows]) => ({
    id,
    label,
    content: <PerformanceTable compact title={label} rows={rows} />,
  }));
  const ids = new Set(workload.map(({ departmentId }) => departmentId));
  const options = departments.filter(({ id }) => ids.has(id)).map(({ id, name }) => ({
    value: id,
    label: policyText(name, language),
  }));
  const names = new Map(options.map(({ value, label }) => [value, label]));
  const selected = typeof department === "string" && names.has(department) ? department : "";
  const rows = workload.filter(({ departmentId }) => !selected || departmentId === selected)
    .sort((a, b) => b.overdueTasks - a.overdueTasks || b.openTasks - a.openTasks);
  const more = rows.slice(VISIBLE_OFFICERS);
  return (
    <div className="grid min-w-0 gap-4">
      <section className="min-w-0 rounded-2xl bg-card p-4 shadow-soft sm:px-6">
        {tabs.length ? (
          <ReportTabs key={tabs.map(({ id }) => id).join("-")} title={reports.breakdown} tabs={tabs} />
        ) : (
          <>
            <h2 className="text-lg font-semibold">{reports.breakdown}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{reports.none}</p>
          </>
        )}
      </section>
      {workload.length > 0 && (
        <section className="@container min-w-0 rounded-2xl bg-card p-4 shadow-soft sm:px-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-semibold">
                <UsersIcon className="size-5 text-primary" aria-hidden="true" />
                {reports.workload}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">{reports.current}</p>
            </div>
            {options.length > 1 && (
              <div className="w-full max-w-64">
                <FilterSelect compact label={admin.department} name="workloadDepartment"
                  empty={map.allDepartments} value={selected} options={options} />
              </div>
            )}
          </div>
          <WorkloadTable rows={rows.slice(0, VISIBLE_OFFICERS)} departmentNames={names} />
          {more.length > 0 && (
            <div className="border-t">
              <MoreDetails label={fill(today.showAll, { count: String(rows.length) })}>
                <WorkloadTable rows={more} departmentNames={names} />
              </MoreDetails>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
