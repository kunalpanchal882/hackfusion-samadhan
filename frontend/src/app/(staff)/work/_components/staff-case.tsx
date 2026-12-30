import type { CaseAttachment, CaseDetail, CaseTasks as Tasks } from "@hackfusion/shared";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { CaseDepartments } from "@/features/cases/components/case-departments";
import { CaseFacts } from "@/features/cases/components/case-facts";
import { Timeline } from "@/features/cases/components/timeline";
import { getQuestions } from "@/features/cases/queries";
import { dutyOn } from "@/features/casework/case-duty";
import { AiSuggestions } from "@/features/casework/components/ai-suggestions";
import { CaseTasks } from "@/features/casework/components/case-tasks";
import { RepairEvidence } from "@/features/casework/components/repair-evidence";
import type { Viewer } from "@/features/casework/task-access";
import { WorkPlan } from "@/features/plans/components/work-plan";
import { HiddenName } from "@/features/reveals/components/hidden-name";

const isRepair = ({ purpose }: CaseAttachment) =>
  purpose === "BEFORE_RESOLUTION" || purpose === "AFTER_RESOLUTION";

/** Everything staff read and do on a case, below its title and next step. */
export async function StaffCase({
  item,
  tasks,
  viewer,
}: {
  item: CaseDetail;
  tasks: Tasks["tasks"];
  viewer: Viewer;
}) {
  const isLead = dutyOn(viewer, item) === "lead";
  const sent = { ...item, attachments: item.attachments.filter((file) => !isRepair(file)) };
  const repair = item.attachments.filter(isRepair);
  return (
    <div className="grid grid-cols-1 gap-10">
      <HiddenName item={item} role={viewer.role} />
      <CaseDepartments departments={item.departments} />
      <CaseTasks caseId={item.id} tasks={tasks} viewer={viewer} canSplit={isLead}>
        {item.departments.length > 1 && <WorkPlan caseId={item.id} tasks={tasks} />}
      </CaseTasks>
      <CaseFacts item={sent} questions={await getQuestions(item)} forStaff />
      <Suspense fallback={<Skeleton className="h-40 rounded-xl" />}>
        <AiSuggestions
          caseId={item.id}
          primaryTaskId={tasks.find(({ primary }) => primary)?.id}
          canSplit={isLead}
        />
      </Suspense>
      {(item.staff?.evidenceMode === "BEFORE_AFTER" || repair.length > 0) && (
        <RepairEvidence caseId={item.id} photos={repair} viewer={viewer} canUpload={isLead} />
      )}
      <Timeline id={item.id} />
    </div>
  );
}
