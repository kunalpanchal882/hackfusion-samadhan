import type { DepartmentTask } from "@hackfusion/shared";
import { ArrowLeftRightIcon } from "lucide-react";
import { getText } from "@/lib/i18n/server";
import { transferToDecide, type Viewer } from "../task-access";
import { TaskGrid } from "./task-grid";

export async function TransfersToDecide({
  tasks,
  viewer,
}: {
  tasks: DepartmentTask[];
  viewer: Viewer;
}) {
  const { text } = await getText();
  const toDecide = tasks.filter((task) => transferToDecide(viewer, task));
  if (toDecide.length === 0) return null;
  return (
    <section className="grid grid-cols-1 gap-4">
      <h2 className="flex items-center gap-2 text-xl font-semibold">
        <ArrowLeftRightIcon aria-hidden="true" className="size-5 text-primary" />
        {text.staff.today.transfers}
      </h2>
      <TaskGrid tasks={toDecide} viewer={viewer} />
    </section>
  );
}
