import type { DepartmentTask } from "@hackfusion/shared";
import type { ListPlace } from "@/components/case-row-link";
import { DataTable } from "@/components/data-table";
import { getText } from "@/lib/i18n/server";
import type { Viewer } from "../task-access";
import { TaskActions } from "./task-actions";
import { TaskRow } from "./task-row";

export async function TaskGrid({ tasks, viewer, list }: { tasks: DepartmentTask[]; viewer: Viewer; list?: ListPlace }) {
  const { text } = await getText();
  return (
    <DataTable label={text.staff.today.tasks} columns={[
      { label: text.staff.today.tasks, className: "w-1/2" },
      { label: text.cases.statusHeading },
    ]}>
      {tasks.map((task) => (
        <TaskRow key={task.id} task={task} list={list} showOwner>
          <TaskActions task={task} viewer={viewer} />
        </TaskRow>
      ))}
    </DataTable>
  );
}
