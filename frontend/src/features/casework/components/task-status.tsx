import type { DepartmentTask } from "@hackfusion/shared";
import {
  CheckIcon,
  CircleIcon,
  CirclePlayIcon,
  HourglassIcon,
  RotateCcwIcon,
  WrenchIcon,
  XIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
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
  const ready = task.canStart && task.status === "PENDING" && !task.loopStopped;
  const Icon = task.loopStopped ? RotateCcwIcon : waiting ? HourglassIcon : ready ? CirclePlayIcon : ICONS[task.status];
  const { filters } = text.staff.today;
  return (
    <span
      className={cn(
        "inline-flex w-fit max-w-full items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold",
        waiting ? "bg-warning-tint text-warning" : ready ? "bg-success-tint text-success" : "bg-secondary",
      )}
    >
      <Icon
        className={task.status === "COMPLETED" ? "size-3.5 text-success" : "size-3.5"}
        aria-hidden="true"
      />
      {waiting ? filters.waiting : ready ? filters.ready : text.staff.task.statuses[task.status]}
    </span>
  );
}
