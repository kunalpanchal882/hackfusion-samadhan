import type { Metadata } from "next";
import { InboxIcon } from "lucide-react";
import { Suspense } from "react";
import { EmptyPanel } from "@/components/empty-panel";
import { PageFrame } from "@/components/layout/page-frame";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { SplitView } from "@/components/layout/split-view";
import { CASE_ROLES, requireStaff } from "@/features/auth/queries";
import { CaseFilters } from "@/features/cases/components/case-filters";
import { CaseRows } from "@/features/cases/components/case-rows";
import { TalukaFilter } from "@/features/cases/components/taluka-filter";
import { listCases, STAFF_FILTERS, toFilter } from "@/features/cases/queries";
import { getTalukas } from "@/features/casework/queries";
import { isPhone } from "@/lib/device";
import { getText } from "@/lib/i18n/server";
import { CaseBeside } from "../_components/case-beside";

export const metadata: Metadata = { title: "Cases" };

export default function StaffCasesPage(props: PageProps<"/work/cases">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Cases {...props} />
    </Suspense>
  );
}

async function Cases({ searchParams }: PageProps<"/work/cases">) {
  const user = await requireStaff("/work/cases", CASE_ROLES);
  const [query, { text }, talukas, phone] = await Promise.all([
    searchParams,
    getText(),
    getTalukas(),
    isPhone(),
  ]);
  const filter = toFilter(query.filter ?? "open");
  const taluka = talukas.find((name) => name === query.taluka);
  const cursor = typeof query.cursor === "string" ? query.cursor : undefined;
  const page = await listCases({ filter, taluka, cursor });
  const first = phone ? undefined : page.items[0]?.id;
  const openCase = typeof query.case === "string" ? query.case : first;
  const kept = { filter, ...(taluka && { taluka }), ...(cursor && { cursor }) };
  return (
    <PageFrame className="grid grid-cols-1 gap-6 md:py-8">
      <h1 className="text-3xl font-bold">{text.staff.nav.cases}</h1>
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <CaseFilters
          base="/work/cases"
          filters={STAFF_FILTERS}
          active={filter}
          taluka={taluka}
        />
        <div className="md:w-64">
          <TalukaFilter talukas={talukas} taluka={taluka} filter={filter} />
        </div>
      </div>
      {page.items.length === 0 ? (
        <EmptyPanel Icon={InboxIcon} title={text.staff.case.none} />
      ) : (
        <SplitView
          label={text.staff.nav.cases}
          list={
            <CaseRows
              page={page}
              grouped={filter === "open"}
              list={{ path: "/work/cases", query: kept, openCase }}
            />
          }
        >
          <CaseBeside id={openCase} viewer={user} />
        </SplitView>
      )}
    </PageFrame>
  );
}
