import type { DepartmentTask } from "@hackfusion/shared";
import { ArrowDownRightIcon, CirclePlayIcon, HourglassIcon, WrenchIcon } from "lucide-react";
import { DataTable } from "@/components/data-table";
import { PriorityLabel } from "@/components/priority-label";
import { TableCell, TableRow } from "@/components/ui/table";
import { fill, joinNames } from "@/lib/i18n/language";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";

export async function OrderSummary({ tasks }: { tasks: DepartmentTask[] }) {
  const { text, language } = await getText();
  const { plan, today, task: words } = text.staff;
  const open = tasks.filter((task) => task.status === "PENDING" || task.status === "IN_PROGRESS");
  if (!open.length) return null;
  return (
    <DataTable label={plan.title} columns={[
      { label: words.title, className: "w-[48%]" },
      { label: plan.starts },
    ]}>
      {open.map((task) => {
        const dependencies = task.waitingOn.map(({ title }) => policyText(title, language));
        const started = task.status === "IN_PROGRESS";
        const Icon = started ? WrenchIcon : dependencies.length ? ArrowDownRightIcon : task.canStart ? CirclePlayIcon : HourglassIcon;
        const order = dependencies.length
          ? fill(plan.after, { tasks: joinNames(dependencies, language) })
          : task.canStart ? today.filters.ready : today.filters.waiting;
        return (
          <TableRow key={task.id}>
            <TableCell>
              <p className="font-semibold">{policyText(task.title, language)}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{policyText(task.department.name, language)}</p>
              {task.priority && (
                <div className="mt-1 flex flex-wrap gap-x-1 text-xs">
                  <span className="text-muted-foreground">{today.taskPriority}</span>
                  <PriorityLabel priority={task.priority} />
                </div>
              )}
            </TableCell>
            <TableCell>
              <span className="flex items-start gap-1.5">
                <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
                <span>{started ? today.filters.active : order}</span>
              </span>
            </TableCell>
          </TableRow>
        );
      })}
    </DataTable>
  );
}
