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

export const isVeryUrgent = ({ priority }: DepartmentTask) => priority === "CRITICAL";

/** The tasks of a filter in the order they are listed: very urgent, late, due today, later. */
export function byUrgency(tasks: DepartmentTask[], filter: TaskFilter, readyFirst = false): DepartmentTask[] {
  const rank = (task: DepartmentTask) => (isVeryUrgent(task) ? 0 : task.overdue ? 1 : task.dueToday ? 2 : 3);
  const ordered = tasks.filter((task) => matchesFilter(task, filter)).toSorted((a, b) => rank(a) - rank(b));
  if (!readyFirst || filter !== "all") return ordered;

  // Keep API urgency and deadline positions. Only move blocked work behind its peers.
  const groups = Map.groupBy(ordered.keys(), (index) => {
    const task = ordered[index];
    return [rank(task), task.priority, task.dueAt].join("/");
  });
  const blocked = (task: DepartmentTask) => Number(matchesFilter(task, "waiting"));
  for (const indices of groups.values()) {
    const peers = indices.map((index) => ordered[index]).sort((a, b) => blocked(a) - blocked(b));
    indices.forEach((index, i) => {
      ordered[index] = peers[i];
    });
  }
  return ordered;
}

export const countByFilter = (tasks: DepartmentTask[]) =>
  Object.fromEntries(
    TASK_FILTERS.map((name) => [name, tasks.filter((task) => matchesFilter(task, name)).length]),
  ) as Record<TaskFilter, number>;
