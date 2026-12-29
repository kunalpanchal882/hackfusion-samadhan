import type { DepartmentTask } from "@hackfusion/shared";

export const TASK_FILTERS = ["all", "overdue", "ready", "active", "waiting"] as const;
export type TaskFilter = (typeof TASK_FILTERS)[number];

export function toTaskFilter(value: unknown): TaskFilter {
  return TASK_FILTERS.find((filter) => filter === value) ?? "all";
}

export function matchesFilter(task: DepartmentTask, filter: TaskFilter): boolean {
  switch (filter) {
    case "all":
      return true;
    case "overdue":
      return task.overdue;
    case "ready":
      return task.canStart;
    case "active":
      return task.status === "IN_PROGRESS";
    case "waiting":
      return task.status === "PENDING" && !task.canStart;
  }
}
