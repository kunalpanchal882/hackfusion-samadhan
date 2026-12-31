import type { CaseDetail } from "@hackfusion/shared";
import { dutyOn, positionOn } from "./case-duty";
import type { Viewer } from "./task-access";

/** Sorts the files of a case by who added them and when, and says what this person may add. */
export function repairFiles(item: CaseDetail, viewer: Viewer) {
  const fixedAt = item.resolution?.resolvedAt;
  const photos = item.attachments.filter(({ fromStaff }) => fromStaff);
  const replies = item.attachments.filter(
    ({ fromStaff, createdAt }) => !fromStaff && fixedAt && createdAt > fixedAt,
  );
  return {
    photos,
    /** From the citizen, since the last reported fix. */
    replies,
    /** What the citizen sent with the complaint. */
    reported: item.attachments.filter((file) => !file.fromStaff && !replies.includes(file)),
    required: item.staff?.evidenceMode === "BEFORE_AFTER",
    canUpload: dutyOn(viewer, item) === "lead",
    canAddProof: item.status === "RESOLVED" && positionOn(viewer, item) === "lead",
  };
}
