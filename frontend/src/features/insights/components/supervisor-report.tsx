import type { OfficerWorkload, Performance, PerformanceReport } from "@hackfusion/shared";
import { CircleCheckIcon, ClockAlertIcon, FolderOpenIcon, InboxIcon, UsersIcon, ChartPieIcon } from "lucide-react";
import { PageFrame } from "@/components/layout/page-frame";
import { WorkloadTable } from "@/components/workload-table";
import { fill, LANGUAGES } from "@/lib/i18n/language";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";
import { cn } from "@/lib/utils";
import { ENOUGH_CASES, judgedCases } from "../on-time";
import { CompletionRing } from "./completion-ring";
import { DateRange } from "./date-range";
import { PerformanceTable } from "./performance-table";
import { ReportTabs } from "./report-tabs";

interface Props {
  report: PerformanceReport;
  workload: OfficerWorkload[];
  range: { from?: string; to?: string };
}

export async function SupervisorReport({ report, workload, range }: Props) {
  const { text, language } = await getText();
  const { reports } = text.staff;
  const department = report.byDepartment.length === 1
    ? policyText(report.byDepartment[0].name, language) : undefined;
  const note = [department, !range.from && !range.to && text.common.allDates].filter(Boolean).join(" · ");
  const groups = [
    ["category", text.staff.case.category, report.byCategory],
    ["taluka", text.staff.case.taluka, report.byTaluka],
    ["department", text.cases.department, report.byDepartment],
  ] as const;
  const available = groups.filter(([, , rows]) => rows.length);
  return (
    <PageFrame
      Icon={ChartPieIcon}
      title={reports.title}
      note={note}
      className="grid grid-cols-1 gap-4"
      actions={
        <div className="grid w-full grid-cols-2 gap-2 sm:w-96">
          <DateRange {...range} />
        </div>
      }
    >
      {report.total.submitted ? (
        <>
          <Summary total={report.total} />
          {available.length > 0 && (
            <section className="rounded-2xl bg-card p-4 shadow-soft sm:px-6">
              <ReportTabs
                title={reports.breakdown}
                tabs={available.map(([id, label, rows]) => ({
                  id, label, content: <PerformanceTable compact title={label} rows={rows} />,
                }))}
              />
            </section>
          )}
        </>
      ) : (
        <p className="rounded-2xl bg-card p-6 text-center text-muted-foreground">{reports.none}</p>
      )}
      {workload.length > 0 && (
        <section className="@container rounded-2xl bg-card p-4 shadow-soft sm:px-6">
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <UsersIcon aria-hidden className="size-5 text-primary" />
            {reports.workload}
          </h2>
          <p className="mt-1 mb-3 text-sm text-muted-foreground">{reports.current}</p>
          <WorkloadTable rows={workload} />
        </section>
      )}
    </PageFrame>
  );
}

async function Summary({ total }: { total: Performance }) {
  const { text, language } = await getText();
  const { reports } = text.staff;
  const { locale } = LANGUAGES[language];
  const count = (n: number) => n.toLocaleString(locale);
  const cards = [
    [InboxIcon, reports.submitted, total.submitted, "bg-primary/10 text-primary"],
    [FolderOpenIcon, reports.open, total.open, "bg-sky-50 text-sky-700"],
    [ClockAlertIcon, reports.overdue, total.overdue, total.overdue ? "bg-destructive/10 text-destructive" : "bg-muted text-muted-foreground"],
    [CircleCheckIcon, reports.finished, total.finished, "bg-emerald-50 text-emerald-700"],
  ] as const;
  const judged = judgedCases(total);
  const share = total.onTimeShare;
  const hours = total.medianHoursToFix;
  const details = [
    [reports.onTimeColumn, share === null ? reports.notYet : judged >= ENOUGH_CASES
      ? share.toLocaleString(locale, { style: "percent" })
      : fill(reports.fewText, { count: count(Math.round(share * judged)), total: count(judged) })],
    [reports.hours, hours === null ? "—" : hours < 1 ? reports.underHour : count(Math.round(hours))],
    [reports.escalated, count(total.escalated)],
    [reports.disputed, count(total.disputed)],
  ];
  return (
    <section className="grid gap-3">
      <div className="grid gap-3 lg:grid-cols-[minmax(13rem,1fr)_minmax(0,3fr)]">
        <CompletionRing total={total} />
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-border shadow-soft sm:grid-cols-4">
        {cards.map(([Icon, label, value, color]) => (
          <div key={label} className="relative bg-card p-4 sm:px-5">
            <dt className="pr-8 text-sm font-medium text-muted-foreground">
              {label}
              <span className={cn("absolute top-3 right-3 grid size-8 place-items-center rounded-xl sm:size-10", color)}>
                <Icon aria-hidden className="size-5" />
              </span>
            </dt>
            <dd className="mt-2 text-3xl font-semibold tabular-nums">{count(value)}</dd>
          </div>
        ))}
        </dl>
      </div>
      <dl className="grid grid-cols-2 gap-3 rounded-2xl border border-primary/10 bg-primary/5 p-4 sm:px-5 lg:grid-cols-4">
        {details.map(([label, value]) => (
          <div key={label}>
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="mt-1 font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
