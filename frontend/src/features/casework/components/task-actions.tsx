import type { DepartmentTask } from "@hackfusion/shared";
import { fill } from "@/lib/i18n/language";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";
import { getDepartments, getWorkload } from "../queries";
import { isDecider, transferToDecide, type Viewer, worksOn } from "../task-access";
import { LoopDecision } from "./loop-decision";
import { TaskButtons } from "./task-buttons";
import { TransferDecision } from "./transfer-decision";

/** The decision a task waits for, or else the work that can be done on it. */
export async function TaskActions({
  task,
  viewer,
}: {
  task: DepartmentTask;
  viewer: Viewer;
}) {
  const [{ text, language }, departments, officers] = await Promise.all([
    getText(),
    getDepartments(),
    isDecider(viewer) ? getWorkload() : [],
  ]);
  const { task: words } = text.staff;
  const nameOf = (id: string) =>
    policyText(departments.find((item) => item.id === id)?.name ?? id, language);
  const departmentOptions = departments.map(({ id }) => ({ value: id, label: nameOf(id) }));

  if (task.status !== "PENDING" && task.status !== "IN_PROGRESS") return null;
  if (task.loopStopped) {
    return viewer.role === "SENIOR_OFFICER" ? (
      <LoopDecision taskId={task.id} departments={departmentOptions} />
    ) : (
      <p className="text-sm">{words.loop}</p>
    );
  }

  const pending = task.transfers.find(({ status }) => status === "PENDING");
  const mine = transferToDecide(viewer, task);
  return (
    <div className="grid gap-3">
      {pending && (
        <div className="rounded-lg bg-muted p-3 text-sm">
          <p className="font-medium">
            {fill(words.fromTo, {
              from: nameOf(pending.fromDepartmentId),
              to: nameOf(pending.toDepartmentId),
            })}
          </p>
          <p className="mt-1 break-words">{pending.reason}</p>
          {!mine && <p className="mt-1 text-muted-foreground">{words.transferWaiting}</p>}
        </div>
      )}
      {mine && <p className="text-sm text-muted-foreground">{text.staff.today.awaitApproval}</p>}
      {mine && <TransferDecision transferId={mine.id} />}
      {!mine && worksOn(viewer, task) && (
        <TaskButtons
          task={{
            id: task.id,
            title: policyText(task.title, language),
            status: task.status,
            canStart: task.canStart,
            departmentId: task.department.id,
            officerId: task.responsible?.id ?? null,
            canMove: !pending,
          }}
          departments={departmentOptions}
          officers={officers
            .filter(({ departmentId }) => departmentId === task.department.id)
            .map(({ officer }) => ({ value: officer.id, label: officer.name ?? officer.id }))}
        />
      )}
    </div>
  );
}
