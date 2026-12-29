import type { DepartmentTask } from "@hackfusion/shared";
import { CoffeeIcon } from "lucide-react";
import { EmptyPanel } from "@/components/empty-panel";
import { FilterPills } from "@/components/filter-pills";
import { getText } from "@/lib/i18n/server";
import type { Viewer } from "../task-access";
import { matchesFilter, TASK_FILTERS, type TaskFilter } from "../task-filter";
import { TaskGrid } from "./task-grid";

export async function MyTasks({
  tasks,
  viewer,
  filter,
}: {
  tasks: DepartmentTask[];
  viewer: Viewer;
  filter: TaskFilter;
}) {
  const { text } = await getText();
  const { today } = text.staff;
  const shown = tasks.filter((task) => matchesFilter(task, filter));
  return (
    <section className="grid grid-cols-1 gap-6">
      <h2 className="text-xl font-semibold">
        {viewer.role === "OFFICER" ? today.tasks : today.leading}
      </h2>
      <FilterPills
        label={today.tasks}
        pills={TASK_FILTERS.map((name) => ({
          href: { pathname: "/work", query: { show: name } },
          label: today.filters[name],
          active: name === filter,
          count: tasks.filter((task) => matchesFilter(task, name)).length,
        }))}
      />
      {shown.length > 0 ? (
        <TaskGrid tasks={shown} viewer={viewer} />
      ) : (
        <EmptyPanel Icon={CoffeeIcon} title={today.none} text={today.noneText} />
      )}
    </section>
  );
}
