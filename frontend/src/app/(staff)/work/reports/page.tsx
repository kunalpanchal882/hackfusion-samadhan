import { ChartPieIcon } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { PageFrame } from "@/components/layout/page-frame";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { requireStaff, STAFF_ROLES } from "@/features/auth/queries";
import { DistrictReportDetails } from "@/features/insights/components/district-report-details";
import { DateRange } from "@/features/insights/components/date-range";
import { NoReports } from "@/features/insights/components/no-reports";
import { SupervisorReport } from "@/features/insights/components/supervisor-report";
import { PerformanceSummary } from "@/features/insights/components/performance-summary";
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
      <PageFrame Icon={ChartPieIcon} title={text.staff.nav.reports}>
        <NoReports />
      </PageFrame>
    );
  }
  const query = await searchParams;
  const range = toRange(query);
  const [report, workload] = await Promise.all([getPerformance(range), getWorkload()]);
  if (role === "SUPERVISOR") {
    return <SupervisorReport report={report} workload={workload} range={range} />;
  }
  return (
    <PageFrame
      Icon={ChartPieIcon}
      title={reports.title}
      note={!range.from && !range.to ? text.common.allDates : undefined}
      className="grid grid-cols-1 gap-8"
      actions={
        <div className="grid w-full gap-3 sm:w-96 sm:grid-cols-2">
          <DateRange {...range} />
        </div>
      }
    >
      <PerformanceSummary total={report.total} />
      <DistrictReportDetails report={report} workload={workload} department={query.workloadDepartment} />
    </PageFrame>
  );
}
