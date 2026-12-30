import type { DepartmentTask } from "@hackfusion/shared";
import type { CaseDuty } from "./case-duty";
import { type Viewer, worksOn } from "./task-access";

const isOpen = ({ status }: DepartmentTask) => status === "PENDING" || status === "IN_PROGRESS";

/** The lead sees everything the case waits for. Others see their own part. */
export function tasksToFinish(tasks: DepartmentTask[], viewer: Viewer, duty: CaseDuty) {
  if (duty === "waiting" || duty === "finished") return [];
  const open = tasks.filter(isOpen);
  return duty === "lead"
    ? open.filter(({ required }) => required)
    : open.filter((task) => worksOn(viewer, task));
}
