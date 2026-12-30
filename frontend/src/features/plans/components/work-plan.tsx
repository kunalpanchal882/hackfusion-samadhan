import type { CaseTasks } from "@hackfusion/shared";
import { fill, formatDate } from "@/lib/i18n/language";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";
import { getPlan } from "../queries";
import { AnswerPlan } from "./answer-plan";
import { ChangeOrder } from "./change-order";
import { DepartmentAnswers } from "./department-answers";
import { Discussion } from "./discussion";

/** The last row of the task list: whether the departments agree on its order, and their talk. */
export async function WorkPlan({
  caseId,
  tasks,
}: {
  caseId: string;
  tasks: CaseTasks["tasks"];
}) {
  const [{ text, language }, plan] = await Promise.all([getText(), getPlan(caseId)]);
  if (!plan) return null;
  const { plan: words } = text.staff;
  const { status, round, decision } = plan;
  const settled = status === "AGREED" || status === "DECIDED";
  const openTasks = tasks
    .filter((task) => task.status === "PENDING" || task.status === "IN_PROGRESS")
    .map((task) => ({
      id: task.id,
      title: policyText(task.title, language),
      priority: task.priority ?? "MEDIUM",
      waitsFor: task.waitingOn.map(({ id }) => id),
      started: task.status === "IN_PROGRESS",
    }));
  return (
    <div className="grid gap-4 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 basis-60">
          <h3 className="font-semibold">{words.title}</h3>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {fill(words.statuses[status], {
              time: formatDate(plan.endsAt, language, true),
              name: decision?.by ?? text.staff.roles.SENIOR_OFFICER,
            })}
          </p>
          {decision && <p className="mt-1 text-sm break-words">{decision.reason}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          {plan.canAnswer && <AnswerPlan caseId={caseId} round={round} />}
          {(plan.canChange || plan.canDecide) && (
            <ChangeOrder
              // Opens with the current order after somebody changed it.
              key={round}
              caseId={caseId}
              round={round}
              tasks={openTasks}
              decides={plan.canDecide}
              main={plan.canDecide && status === "DISPUTED"}
            />
          )}
        </div>
      </div>
      {!settled && <DepartmentAnswers departments={plan.departments} />}
      <Discussion
        caseId={caseId}
        messages={plan.messages}
        canWrite={plan.canWrite}
        open={!settled && plan.messages.length > 0}
      />
    </div>
  );
}
