import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageFrame } from "@/components/layout/page-frame";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { requireStaff, STAFF_ROLES } from "@/features/auth/queries";
import { CaseHeader } from "@/features/cases/components/case-header";
import { getCase } from "@/features/cases/queries";
import { CaseDesk } from "@/features/casework/components/case-desk";
import { getCaseTasks } from "@/features/casework/queries";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";
import { StaffCase } from "../../_components/staff-case";

export const metadata: Metadata = { title: "Case" };

export default function StaffCasePage(props: PageProps<"/work/cases/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Case {...props} />
    </Suspense>
  );
}

async function Case({ params }: PageProps<"/work/cases/[id]">) {
  const { id } = await params;
  const user = await requireStaff(`/work/cases/${id}`, STAFF_ROLES);
  const item = await getCase(id);
  if (!item) notFound();
  const [{ text, language }, { tasks, allRequiredComplete }] = await Promise.all([
    getText(),
    getCaseTasks(id),
  ]);
  return (
    <PageFrame
      title={
        item.category ? policyText(item.category.subcategory, language) : text.cases.untitled
      }
      note={item.reference && `${text.cases.reference} ${item.reference}`}
      className="grid grid-cols-1 items-start gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1fr)_24rem] lg:grid-rows-[auto_1fr]"
    >
      <CaseHeader item={item} forStaff titled={false} />
      <aside className="lg:sticky lg:top-0 lg:row-span-2">
        <CaseDesk item={item} viewer={user} tasks={tasks} tasksDone={allRequiredComplete} />
      </aside>
      <StaffCase item={item} tasks={tasks} viewer={user} />
    </PageFrame>
  );
}
