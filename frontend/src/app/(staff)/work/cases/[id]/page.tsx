import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageFrame } from "@/components/layout/page-frame";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { requireStaff, STAFF_ROLES } from "@/features/auth/queries";
import { CaseHeader } from "@/features/cases/components/case-header";
import { getCase } from "@/features/cases/queries";
import { CaseDesk } from "@/features/casework/components/case-desk";
import { ProblemGroup } from "@/features/patterns/components/problem-group";
import { WorkPlan } from "@/features/plans/components/work-plan";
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
      detail
      title={item.category ? policyText(item.category.subcategory, language) : text.cases.untitled}
      note={item.reference && `${text.cases.reference} ${item.reference}`}
      className="grid min-w-0 grid-cols-1 items-start gap-4 @4xl/detail:grid-cols-[minmax(0,1fr)_21rem] @4xl/detail:grid-rows-[auto_minmax(0,1fr)]"
    >
      <CaseHeader item={item} forStaff titled={false} />
      <aside className="min-w-0 @4xl/detail:col-start-2 @4xl/detail:row-span-2 @4xl/detail:row-start-1">
        <CaseDesk
          item={item} viewer={user} tasks={tasks} tasksDone={allRequiredComplete}
          linked={<ProblemGroup caseId={item.id} group={item.group} role={user.role} />}
        >
          {item.departments.length > 1 && <WorkPlan caseId={item.id} tasks={tasks} decisionOnly />}
        </CaseDesk>
      </aside>
      <div className="min-w-0 @4xl/detail:col-start-1">
        <StaffCase item={item} tasks={tasks} viewer={user} />
      </div>
    </PageFrame>
  );
}
