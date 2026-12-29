import type { Metadata } from "next";
import { InboxIcon } from "lucide-react";
import { Suspense } from "react";
import { EmptyPanel } from "@/components/empty-panel";
import { PageFrame } from "@/components/layout/page-frame";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { CASE_ROLES, requireStaff } from "@/features/auth/queries";
import { CaseFilters } from "@/features/cases/components/case-filters";
import { CaseList } from "@/features/cases/components/case-list";
import { TalukaFilter } from "@/features/cases/components/taluka-filter";
import { STAFF_FILTERS, toFilter } from "@/features/cases/queries";
import { getTalukas } from "@/features/casework/queries";
import { getText } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Cases" };

export default function StaffCasesPage(props: PageProps<"/work/cases">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Cases {...props} />
    </Suspense>
  );
}

async function Cases({ searchParams }: PageProps<"/work/cases">) {
  await requireStaff("/work/cases", CASE_ROLES);
  const [query, { text }, talukas] = await Promise.all([
    searchParams,
    getText(),
    getTalukas(),
  ]);
  const filter = toFilter(query.filter ?? "open");
  const taluka = talukas.find((name) => name === query.taluka);
  return (
    <PageFrame className="grid grid-cols-1 gap-6">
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
      <CaseList
        base="/work/cases"
        filter={filter}
        taluka={taluka}
        cursor={typeof query.cursor === "string" ? query.cursor : undefined}
        empty={<EmptyPanel Icon={InboxIcon} title={text.staff.case.none} />}
      />
    </PageFrame>
  );
}
