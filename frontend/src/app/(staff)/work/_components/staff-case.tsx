import type { CaseDetail, CaseTasks as Tasks } from "@hackfusion/shared";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { CaseDepartments } from "@/features/cases/components/case-departments";
import { CaseFacts } from "@/features/cases/components/case-facts";
import { Timeline } from "@/features/cases/components/timeline";
import { getQuestions } from "@/features/cases/queries";
import { AiSuggestions } from "@/features/casework/components/ai-suggestions";
import { CaseTasks } from "@/features/casework/components/case-tasks";
import { RepairEvidence } from "@/features/casework/components/repair-evidence";
import { caseSection } from "@/features/casework/case-section";
import { repairFiles } from "@/features/casework/repair-files";
import type { Viewer } from "@/features/casework/task-access";
import { WorkPlan } from "@/features/plans/components/work-plan";
import { getText } from "@/lib/i18n/server";
import { HiddenName } from "@/features/reveals/components/hidden-name";

/** Everything staff read and do on a case, below its title and next step. */
export async function StaffCase({
  item,
  tasks,
  viewer,
  beside = false,
}: {
  item: CaseDetail;
  tasks: Tasks["tasks"];
  viewer: Viewer;
  beside?: boolean;
}) {
  const { text } = await getText();
  const { reported, ...evidence } = repairFiles(item, viewer);
  const { photos, replies, required, canUpload: isLead, canAddProof } = evidence;
  const hasEvidence =
    required || isLead || canAddProof || photos.length > 0 || replies.length > 0;
  const section = (part: string) => caseSection(item.id, part, beside);
  const links = [
    ["facts", text.staff.case.reported],
    ...(hasEvidence ? [["evidence", text.staff.evidence.title]] : []),
    ["tasks", text.staff.task.title],
    ...(item.identityProtected && viewer.role !== "ADMIN" ? [["privacy", text.staff.reveal.privacy]] : []),
    ["advice", text.staff.ai.title],
    ["history", text.cases.progress],
  ];
  return (
    <div className="grid min-w-0 grid-cols-1 gap-4">
      <nav
        aria-label={text.staff.nav.cases}
        className="flex gap-x-4 rounded-xl bg-card px-3 shadow-soft max-md:overflow-x-auto md:sticky md:flex-wrap md:gap-x-3 md:top-0 md:z-10"
      >
        {links.map(([id, label]) => (
          <a
            key={id}
            href={`#${section(id)}`}
            className="flex min-h-11 max-w-full shrink-0 items-center text-sm font-medium wrap-anywhere text-link hover:underline"
          >
            {label}
          </a>
        ))}
      </nav>
      <div id={section("facts")} className="scroll-mt-28">
        <CaseFacts item={{ ...item, attachments: reported }} questions={await getQuestions(item)} forStaff />
      </div>
      {hasEvidence && (
        <div id={section("evidence")} className="scroll-mt-28">
          <RepairEvidence caseId={item.id} viewer={viewer} {...evidence} />
        </div>
      )}
      <CaseDepartments departments={item.departments} />
      <div id={section("tasks")} className="scroll-mt-28">
        <CaseTasks caseId={item.id} tasks={tasks} viewer={viewer} canSplit={isLead}>
          {item.departments.length > 1 && <WorkPlan caseId={item.id} tasks={tasks} />}
        </CaseTasks>
      </div>
      {item.identityProtected && viewer.role !== "ADMIN" && (
        <div id={section("privacy")} className="scroll-mt-28">
          <HiddenName item={item} role={viewer.role} />
        </div>
      )}
      <div id={section("advice")} className="scroll-mt-28">
        <Suspense fallback={<Skeleton className="h-40 rounded-xl" />}>
          <AiSuggestions
            caseId={item.id}
            primaryTaskId={tasks.find(({ primary }) => primary)?.id}
            canSplit={isLead}
          />
        </Suspense>
      </div>
      <div id={section("history")} className="scroll-mt-28">
        <Timeline id={item.id} />
      </div>
    </div>
  );
}
