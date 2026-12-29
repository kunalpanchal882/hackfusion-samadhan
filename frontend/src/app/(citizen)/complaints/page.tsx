import type { Metadata } from "next";
import { Suspense } from "react";
import { PageFrame } from "@/components/layout/page-frame";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { requireCitizen } from "@/features/auth/queries";
import { CaseFilters } from "@/features/cases/components/case-filters";
import { CaseList } from "@/features/cases/components/case-list";
import { NoComplaints } from "@/features/cases/components/no-complaints";
import { FILTERS, toFilter } from "@/features/cases/queries";
import { getText } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Your complaints" };

export default function ComplaintsPage(props: PageProps<"/complaints">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Complaints {...props} />
    </Suspense>
  );
}

async function Complaints({ searchParams }: PageProps<"/complaints">) {
  await requireCitizen("/complaints");
  const [{ filter, cursor }, { text }] = await Promise.all([searchParams, getText()]);
  const active = toFilter(filter);
  return (
    <PageFrame>
      <h1 className="text-3xl font-bold">{text.cases.title}</h1>
      <div className="my-6">
        <CaseFilters base="/complaints" filters={FILTERS} active={active} />
      </div>
      <CaseList
        base="/complaints"
        filter={active}
        cursor={typeof cursor === "string" ? cursor : undefined}
        empty={<NoComplaints />}
      />
    </PageFrame>
  );
}
