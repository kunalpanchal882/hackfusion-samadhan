import type { Metadata } from "next";
import Form from "next/form";
import { Suspense } from "react";
import { PageFrame } from "@/components/layout/page-frame";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { Button } from "@/components/ui/button";
import { WorkloadTable } from "@/components/workload-table";
import { REPORT_ROLES, requireStaff } from "@/features/auth/queries";
import { DateRange } from "@/features/insights/components/date-range";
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
  await requireStaff("/work/reports", REPORT_ROLES);
  const range = toRange(await searchParams);
  const [{ text }, report, workload] = await Promise.all([
    getText(),
    getPerformance(range),
    getWorkload(),
  ]);
  const { reports } = text.staff;
  return (
    <PageFrame className="grid grid-cols-1 gap-12">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <h1 className="text-3xl font-bold">{reports.title}</h1>
        <Form
          action="/work/reports"
          className="grid grid-cols-2 items-end gap-4 sm:grid-cols-[1fr_1fr_auto]"
        >
          <DateRange {...range} />
          <Button type="submit" variant="outline" size="lg" className="max-sm:col-span-2">
            {reports.apply}
          </Button>
        </Form>
      </div>
      <PerformanceSummary total={report.total} />
      <PerformanceTable title={reports.byDepartment} rows={report.byDepartment} />
      <PerformanceTable title={reports.byCategory} rows={report.byCategory} />
      <PerformanceTable title={reports.byTaluka} rows={report.byTaluka} />
      {workload.length > 0 && (
        <section className="grid grid-cols-1 gap-3">
          <h2 className="text-xl font-semibold">{reports.workload}</h2>
          <WorkloadTable rows={workload} />
        </section>
      )}
    </PageFrame>
  );
}
