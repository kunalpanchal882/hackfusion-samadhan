import type { CaseDetail } from "@hackfusion/shared";
import type { Viewer } from "./task-access";

export type CaseDuty = "lead" | "waiting" | "finished" | "otherDepartment" | "otherOfficer";

/** Who acts next. Only decides which buttons to show: the API checks every action itself. */
export function dutyOn(viewer: Viewer, item: CaseDetail): CaseDuty {
  if (item.status === "RESOLVED") return "waiting";
  if (item.status === "CLOSED" || item.status === "CANCELLED") return "finished";
  return positionOn(viewer, item);
}

/** The same, whatever the state of the case. */
export function positionOn(
  viewer: Viewer,
  item: CaseDetail,
): Extract<CaseDuty, "lead" | "otherDepartment" | "otherOfficer"> {
  if (viewer.role === "SENIOR_OFFICER") return "lead";
  if (viewer.departmentId !== item.department?.id) return "otherDepartment";
  const officer = item.staff?.officer;
  if (viewer.role === "OFFICER" && officer && officer.id !== viewer.id) return "otherOfficer";
  return "lead";
}
