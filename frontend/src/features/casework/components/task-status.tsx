import type { DepartmentTask } from "@hackfusion/shared";
import {
  CheckIcon,
  CircleIcon,
  HourglassIcon,
  RotateCcwIcon,
  WrenchIcon,
  XIcon,
} from "lucide-react";
import { getText } from "@/lib/i18n/server";

const ICONS = {
  PENDING: CircleIcon,
  IN_PROGRESS: WrenchIcon,
  COMPLETED: CheckIcon,
  CANCELLED: XIcon,
};

export async function TaskStatus({ task }: { task: DepartmentTask }) {
  const { text } = await getText();
  const waiting = task.status === "PENDING" && !task.canStart;
  const Icon = task.loopStopped ? RotateCcwIcon : waiting ? HourglassIcon : ICONS[task.status];
  return (
    <span className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5 text-xs font-semibold">
      <Icon
        className={task.status === "COMPLETED" ? "size-3.5 text-success" : "size-3.5"}
        aria-hidden="true"
      />
      {waiting ? text.staff.today.filters.waiting : text.staff.task.statuses[task.status]}
    </span>
  );
}
