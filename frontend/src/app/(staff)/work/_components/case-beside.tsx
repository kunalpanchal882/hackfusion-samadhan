import { ArrowUpRightIcon, FileTextIcon, MousePointerClickIcon } from "lucide-react";
import { Suspense } from "react";
import { EmptyPanel } from "@/components/empty-panel";
import { TextLink } from "@/components/text-link";
import { Skeleton } from "@/components/ui/skeleton";
import { CaseHeader } from "@/features/cases/components/case-header";
import { getCase } from "@/features/cases/queries";
import { CaseDesk } from "@/features/casework/components/case-desk";
import { ProblemGroup } from "@/features/patterns/components/problem-group";
import { WorkPlan } from "@/features/plans/components/work-plan";
import { getCaseTasks } from "@/features/casework/queries";
import type { Viewer } from "@/features/casework/task-access";
import { getText } from "@/lib/i18n/server";
import { StaffCase } from "./staff-case";

/** The case that is open next to a list. */
export async function CaseBeside({ id, viewer }: { id?: string; viewer: Viewer }) {
  const { text } = await getText();
  const nothing = <EmptyPanel Icon={MousePointerClickIcon} title={text.staff.today.choose} />;
  if (!id) return nothing;
  return (
    <Suspense key={id} fallback={<Skeleton className="h-96 rounded-xl" />}>
      <OpenCase id={id} viewer={viewer} otherwise={nothing} />
    </Suspense>
  );
}

async function OpenCase({
  id,
  viewer,
  otherwise,
}: {
  id: string;
  viewer: Viewer;
  otherwise: React.ReactNode;
}) {
  const item = await getCase(id);
  if (!item) return otherwise;
  const [{ text }, { tasks, allRequiredComplete }] = await Promise.all([getText(), getCaseTasks(id)]);
  return (
    <div className="mx-auto grid w-full min-w-0 max-w-[44rem] grid-cols-1 gap-4">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-x-3">
          <span className="inline-flex items-center gap-2 text-sm font-medium text-link">
            <FileTextIcon className="size-4" aria-hidden="true" />
            {text.staff.today.related}
          </span>
          <TextLink href={`/work/cases/${id}`}>
            {text.staff.today.fullPage}
            <ArrowUpRightIcon className="ms-1 size-4" aria-hidden="true" />
          </TextLink>
        </div>
        <CaseHeader item={item} forStaff />
      </div>
      <CaseDesk
        beside item={item} viewer={viewer} tasks={tasks} tasksDone={allRequiredComplete}
        linked={<ProblemGroup caseId={item.id} group={item.group} role={viewer.role} />}
      >
        {item.departments.length > 1 && <WorkPlan caseId={item.id} tasks={tasks} decisionOnly />}
      </CaseDesk>
      <StaffCase beside item={item} tasks={tasks} viewer={viewer} />
    </div>
  );
}
