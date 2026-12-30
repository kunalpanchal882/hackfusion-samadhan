import type { DepartmentTask } from "@hackfusion/shared";
import { CoffeeIcon } from "lucide-react";
import type { ListPlace } from "@/components/case-row-link";
import { DueGroups } from "@/components/due-groups";
import { EmptyPanel } from "@/components/empty-panel";
import { FilterPills } from "@/components/filter-pills";
import { getText } from "@/lib/i18n/server";
import { getWorkload } from "../queries";
import { isDecider, type Viewer } from "../task-access";
import { byUrgency, countByFilter, isVeryUrgent, TASK_FILTERS, type TaskFilter } from "../task-filter";
import { AssignTask } from "./assign-task";
import { TaskRow } from "./task-row";

export async function MyTasks({
  tasks,
  viewer,
  filter,
  openCase,
}: {
  tasks: DepartmentTask[];
  viewer: Viewer;
  filter: TaskFilter;
  openCase?: string;
}) {
  const [{ text }, officers] = await Promise.all([
    getText(),
    isDecider(viewer) ? getWorkload() : [],
  ]);
  const { today } = text.staff;
  const shown = byUrgency(tasks, filter);
  const counts = countByFilter(tasks);
  const list: ListPlace = { path: "/work", query: { show: filter }, openCase };
  const row = (task: DepartmentTask) => {
    const choices = officers.filter(({ departmentId }) => departmentId === task.department.id);
    return (
      <>
        <TaskRow task={task} list={list} />
        {!task.responsible && choices.length > 0 && (
          <div className="flex justify-end px-4 pb-3.5">
            <AssignTask
              taskId={task.id}
              officerId={null}
              officers={choices.map(({ officer }) => ({
                value: officer.id,
                label: officer.name ?? officer.id,
              }))}
            />
          </div>
        )}
      </>
    );
  };
  return (
    <section className="grid grid-cols-1 gap-4">
      <h2 className="text-xl font-medium">
        {viewer.role === "OFFICER" ? today.tasks : today.leading}
      </h2>
      {/* The side menu has the same filters on wide screens. */}
      <div className="lg:hidden">
        <FilterPills
          label={today.tasks}
          pills={TASK_FILTERS.map((name) => ({
            href: { pathname: "/work", query: { show: name } },
            label: today.filters[name],
            active: name === filter,
            count: counts[name],
          }))}
        />
      </div>
      {shown.length > 0 ? (
        <DueGroups
          items={shown.map((task) => ({ ...task, veryUrgent: isVeryUrgent(task) }))}
          row={row}
        />
      ) : (
        <EmptyPanel Icon={CoffeeIcon} title={today.none} text={today.noneText} />
      )}
    </section>
  );
}
