import type { DepartmentTask, User } from "@hackfusion/shared";

export type Viewer = Pick<User, "id" | "role" | "departmentId">;

export const isDecider = ({ role }: Viewer) =>
  role === "SUPERVISOR" || role === "SENIOR_OFFICER";

/**
 * Which buttons a person sees. The API makes the real decision, so a wrong guess here only shows
 * a button that is then refused.
 */
export function worksOn(viewer: Viewer, task: DepartmentTask): boolean {
  if (viewer.role === "SENIOR_OFFICER") return true;
  if (viewer.departmentId !== task.department.id) return false;
  return (
    viewer.role === "SUPERVISOR" || !task.responsible || task.responsible.id === viewer.id
  );
}

/** The transfer this person can approve or decline now. */
export function transferToDecide(viewer: Viewer, task: DepartmentTask) {
  if (!isDecider(viewer)) return undefined;
  return task.transfers.find(
    ({ status, fromDepartmentId }) =>
      status === "PENDING" &&
      (viewer.role === "SENIOR_OFFICER" || fromDepartmentId === viewer.departmentId),
  );
}
