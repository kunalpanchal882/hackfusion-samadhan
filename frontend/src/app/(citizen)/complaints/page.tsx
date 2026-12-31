import { FilesIcon } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { PageFrame } from "@/components/layout/page-frame";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { SignInFirst } from "@/components/sign-in-first";
import { getVisitor } from "@/features/auth/queries";
import { FilterSelect } from "@/components/forms/filter-select";
import { CaseViewSwitch } from "@/features/cases/components/case-view-switch";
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
  if (!(await getVisitor())) return <SignInFirst page="complaints" />;
  const [{ filter, cursor, view }, { text }] = await Promise.all([searchParams, getText()]);
  const active = toFilter(filter);
  const layout = view === "cards" ? "cards" : "table";
  const pageCursor = typeof cursor === "string" ? cursor : undefined;
  return (
    <PageFrame Icon={FilesIcon} title={text.cases.title} detail className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="w-36 max-w-full sm:w-44">
          <FilterSelect
            compact label={text.common.filters} name="filter" empty={text.cases.filters.all}
            value={active === "all" ? "" : active}
            options={FILTERS.filter((value) => value !== "all").map((value) => ({
              value, label: text.cases.filters[value],
            }))}
          />
        </div>
        <CaseViewSwitch base="/complaints" query={{ filter: active, view: layout, ...(pageCursor && { cursor: pageCursor }) }} />
      </div>
      <CaseList
        filter={active}
        cursor={pageCursor}
        view={layout}
        empty={<NoComplaints filter={active} view={layout} />}
      />
    </PageFrame>
  );
}
