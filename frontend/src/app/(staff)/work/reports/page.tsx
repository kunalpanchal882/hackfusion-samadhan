import type { Metadata } from "next";
import { Suspense } from "react";
import { PageFrame } from "@/components/layout/page-frame";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { WorkloadTable } from "@/components/workload-table";
import { requireStaff, STAFF_ROLES } from "@/features/auth/queries";
import { DateRange } from "@/features/insights/components/date-range";
import { NoReports } from "@/features/insights/components/no-reports";
import { PerformanceSummary } from "@/features/insights/components/performance-summary";
import { PerformanceTable } from "@/features/insights/components/performance-table";
import { getPerformance, getWorkload, toRange } from "@/features/insights/queries";
import { getText } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Reports" };

export default function ReportsPage(props: PageProps<"/work/reports">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Reports {...props} />
    </Suspense>
  );
}

async function Reports({ searchParams }: PageProps<"/work/reports">) {
  const { role } = await requireStaff("/work/reports", STAFF_ROLES);
  const { text } = await getText();
  const { reports } = text.staff;
  if (role === "OFFICER") {
    return (
      <PageFrame title={text.staff.nav.reports}>
        <NoReports />
      </PageFrame>
    );
  }
  const range = toRange(await searchParams);
  const [report, workload] = await Promise.all([getPerformance(range), getWorkload()]);
  return (
    <PageFrame
      title={reports.title}
      className="grid grid-cols-1 gap-12"
      actions={
        <div className="grid w-full grid-cols-2 gap-4 sm:w-96">
          <DateRange {...range} />
        </div>
      }
    >
      <PerformanceSummary total={report.total} />
      <PerformanceTable title={reports.byDepartment} rows={report.byDepartment} />
      <PerformanceTable title={reports.byCategory} rows={report.byCategory} />
      <PerformanceTable title={reports.byTaluka} rows={report.byTaluka} />
      {workload.length > 0 && (
        <section className="grid grid-cols-1 gap-3">
          <h2 className="text-xl font-medium">{reports.workload}</h2>
          <WorkloadTable rows={workload} />
        </section>
      )}
    </PageFrame>
  );
}
