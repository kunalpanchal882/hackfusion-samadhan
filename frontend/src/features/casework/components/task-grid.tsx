import type { DepartmentTask } from "@hackfusion/shared";
import type { Viewer } from "../task-access";
import { TaskCard } from "./task-card";

export function TaskGrid({ tasks, viewer }: { tasks: DepartmentTask[]; viewer: Viewer }) {
  return (
    <ul className="stagger-in grid grid-cols-1 gap-4 @2xl:grid-cols-2">
      {tasks.map((task) => (
        <li key={task.id}>
          <TaskCard task={task} viewer={viewer} />
        </li>
      ))}
    </ul>
  );
}
