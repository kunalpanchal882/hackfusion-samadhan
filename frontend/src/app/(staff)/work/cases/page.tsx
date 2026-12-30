import type { Metadata } from "next";
import { InboxIcon } from "lucide-react";
import { Suspense } from "react";
import { EmptyPanel } from "@/components/empty-panel";
import { PlainFrame } from "@/components/layout/plain-frame";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { Panel } from "@/components/layout/panel";
import { SplitView } from "@/components/layout/split-view";
import { TextLink } from "@/components/text-link";
import { requireStaff, STAFF_ROLES } from "@/features/auth/queries";
import { CaseFilters } from "@/features/cases/components/case-filters";
import { CaseRows } from "@/features/cases/components/case-rows";
import { FindCase } from "@/features/cases/components/find-case";
import { TalukaFilter } from "@/features/cases/components/taluka-filter";
import { listCases, STAFF_FILTERS, toFilter } from "@/features/cases/queries";
import { getTalukas } from "@/features/casework/queries";
import { isPhone } from "@/lib/device";
import { fill } from "@/lib/i18n/language";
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
  const user = await requireStaff("/work/cases", STAFF_ROLES);
  const [query, { text }, talukas, phone] = await Promise.all([
    searchParams,
    getText(),
    getTalukas(),
    isPhone(),
  ]);
  const search = typeof query.search === "string" ? query.search : undefined;
  // A search looks through every case, finished ones too.
  const filter = toFilter(query.filter ?? (search ? "all" : "open"));
  const taluka = talukas.find((name) => name === query.taluka);
  const cursor = typeof query.cursor === "string" ? query.cursor : undefined;
  const page = await listCases({ filter, taluka, search, cursor });
  const first = phone ? undefined : page.items[0]?.id;
  const openCase = typeof query.case === "string" ? query.case : first;
  const kept = { filter, ...(taluka && { taluka }), ...(search && { search }), ...(cursor && { cursor }) };
  return (
    <PlainFrame
      title={
        search ? fill(text.staff.case.results, { search }) : text.staff.nav.cases
      }
      note={search && <TextLink href="/work/cases">{text.staff.case.clearSearch}</TextLink>}
      actions={
        <div className="flex max-w-full flex-col gap-4 md:flex-row md:items-end">
          {/* The side menu has it on wide screens. */}
          <div className="lg:hidden">
            <FindCase search={search} />
          </div>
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
      }
    >
      {page.items.length === 0 ? (
        <Panel>
          <EmptyPanel Icon={InboxIcon} title={text.staff.case.none} />
        </Panel>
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
    </PlainFrame>
  );
}
