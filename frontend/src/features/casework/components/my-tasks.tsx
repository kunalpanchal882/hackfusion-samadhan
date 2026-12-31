import type { DepartmentTask } from "@hackfusion/shared";
import { ClipboardListIcon, CoffeeIcon } from "lucide-react";
import type { ListPlace } from "@/components/case-row-link";
import { DataTable } from "@/components/data-table";
import { EmptyPanel } from "@/components/empty-panel";
import { FilterSelect } from "@/components/forms/filter-select";
import { TextLink } from "@/components/text-link";
import { byProblem, type Linked } from "@/lib/linked";
import { getText } from "@/lib/i18n/server";
import { getWorkload } from "../queries";
import { isDecider, type Viewer } from "../task-access";
import { byUrgency, countByFilter, TASK_FILTERS, type TaskFilter } from "../task-filter";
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
  const [{ text }, officers] = await Promise.all([getText(), isDecider(viewer) ? getWorkload() : []]);
  const { today } = text.staff;
  const shown = byUrgency(tasks, filter, true);
  const counts = countByFilter(tasks);
  const senior = viewer.role === "SENIOR_OFFICER";
  const list: ListPlace = { path: "/work", query: { show: filter, ...(senior && { desk: "tasks" }) }, openCase };
  const row = ({ first: task, others }: Linked<DepartmentTask>) => {
    const choices = officers.filter(({ departmentId }) => departmentId === task.department.id);
    return (
      <TaskRow key={task.id} task={task} linked={others} list={list} showOwner={isDecider(viewer)}>
        {!task.responsible && choices.length > 0 && (
          <AssignTask
            taskId={task.id}
            officerId={null}
            officers={choices.map(({ officer }) => ({
              value: officer.id,
              label: officer.name ?? officer.id,
            }))}
          />
        )}
      </TaskRow>
    );
  };
  return (
    <section className="grid grid-cols-1 gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex flex-wrap items-center gap-2 text-xl font-medium">
          <ClipboardListIcon aria-hidden="true" className="size-5 text-primary" />
          {filter === "all" ? (isDecider(viewer) ? today.leading : today.tasks) : today.filters[filter]}
          <span className="rounded-full bg-brand-tint px-2 text-sm text-link">{shown.length}</span>
        </h2>
        <div className="w-44 max-w-full">
          <FilterSelect
            compact label={text.common.filters} name="show" reset={["case"]}
            value={filter}
            options={TASK_FILTERS.map((name) => ({
              value: name,
              label: today.filters[name] + " (" + counts[name] + ")",
            }))}
          />
        </div>
      </div>
      {shown.length > 0 && (
        <p className="mt-1 text-sm text-muted-foreground max-md:hidden">
          {filter === "waiting" ? today.waitingGuide : isDecider(viewer) ? today.teamGuide : today.officerGuide}
        </p>
      )}
      {shown.length > 0 ? (
        <DataTable label={today.tasks} columns={[
          { label: today.tasks, className: "w-3/5" },
          { label: text.cases.statusHeading },
        ]}>{byProblem(shown, ({ case: { group } }) => group).map(row)}</DataTable>
      ) : filter !== "all" ? (
        <EmptyPanel illustration="work" Icon={CoffeeIcon} title={today.filteredEmpty}>
          <TextLink href={senior ? "/work?desk=tasks" : "/work"}>{today.allTasks}</TextLink>
        </EmptyPanel>
      ) : (
        <EmptyPanel illustration="work" Icon={CoffeeIcon} title={today.none} text={today.noneText} />
      )}
    </section>
  );
}
