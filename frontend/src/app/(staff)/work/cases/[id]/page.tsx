import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageFrame } from "@/components/layout/page-frame";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { Skeleton } from "@/components/ui/skeleton";
import { CASE_ROLES, requireStaff } from "@/features/auth/queries";
import { CaseFacts } from "@/features/cases/components/case-facts";
import { CaseHeader } from "@/features/cases/components/case-header";
import { Timeline } from "@/features/cases/components/timeline";
import { getCase, getQuestions } from "@/features/cases/queries";
import { dutyOn } from "@/features/casework/case-duty";
import { AiSuggestions } from "@/features/casework/components/ai-suggestions";
import { CaseDesk } from "@/features/casework/components/case-desk";
import { CaseTasks } from "@/features/casework/components/case-tasks";
import { RepairEvidence } from "@/features/casework/components/repair-evidence";
import { getCaseTasks } from "@/features/casework/queries";

export const metadata: Metadata = { title: "Case" };

export default function StaffCasePage(props: PageProps<"/work/cases/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <StaffCase {...props} />
    </Suspense>
  );
}

async function StaffCase({ params }: PageProps<"/work/cases/[id]">) {
  const { id } = await params;
  const user = await requireStaff(`/work/cases/${id}`, CASE_ROLES);
  const item = await getCase(id);
  if (!item) notFound();
  const [{ tasks, allRequiredComplete }, questions] = await Promise.all([
    getCaseTasks(id),
    getQuestions(item),
  ]);
  const isLead = dutyOn(user, item) === "lead";
  const isRepair = ({ purpose }: (typeof item.attachments)[number]) =>
    purpose === "BEFORE_RESOLUTION" || purpose === "AFTER_RESOLUTION";
  const sent = { ...item, attachments: item.attachments.filter((file) => !isRepair(file)) };
  const repair = item.attachments.filter(isRepair);
  return (
    <PageFrame className="grid grid-cols-1 items-start gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,1fr)_24rem] lg:grid-rows-[auto_1fr]">
      <CaseHeader item={item} forStaff />
      <aside className="lg:sticky lg:top-28 lg:row-span-2">
        <CaseDesk item={item} viewer={user} tasksDone={allRequiredComplete} />
      </aside>
      <div className="grid grid-cols-1 gap-10">
        <CaseFacts item={sent} questions={questions} forStaff />
        <Suspense fallback={<Skeleton className="h-40 rounded-xl" />}>
          <AiSuggestions
            caseId={id}
            primaryTaskId={tasks.find(({ primary }) => primary)?.id}
            canSplit={isLead}
          />
        </Suspense>
        <CaseTasks caseId={id} tasks={tasks} viewer={user} canSplit={isLead} />
        {(item.staff?.evidenceMode === "BEFORE_AFTER" || repair.length > 0) && (
          <RepairEvidence caseId={id} photos={repair} viewer={user} canUpload={isLead} />
        )}
        <Timeline id={id} />
      </div>
    </PageFrame>
  );
}
