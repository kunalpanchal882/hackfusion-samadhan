import type { OfficerWorkload } from "@hackfusion/shared";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getText } from "@/lib/i18n/server";
import { cn } from "@/lib/utils";

/** Left out where the column would be cut off. */
const ROOMY = "max-sm:hidden @max-lg:hidden";

export async function WorkloadTable({ rows, departmentNames }: {
  rows: OfficerWorkload[];
  departmentNames?: ReadonlyMap<string, string>;
}) {
  const { text } = await getText();
  const { today, task } = text.staff;
  return (
    <Table className="w-full table-fixed text-sm">
      <caption className="sr-only">{today.team}</caption>
      <TableHeader>
        <TableRow>
          <TableHead className="w-1/2 whitespace-normal pl-0 @lg:w-2/5">{task.officer}</TableHead>
          <TableHead className="text-right whitespace-normal wrap-anywhere">{today.open}</TableHead>
          <TableHead className="text-right whitespace-normal wrap-anywhere">{today.overdue}</TableHead>
          <TableHead className={cn("pr-0 text-right whitespace-normal", ROOMY)}>{today.finished}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map(({ officer, departmentId, openTasks, overdueTasks, finishedLast30Days }) => (
          <TableRow key={officer.id} className="h-14 tabular-nums">
            <TableCell className="pl-0 font-medium whitespace-normal wrap-anywhere">
              {officer.name ?? "—"}
              {departmentNames && (
                <span className="mt-0.5 block text-xs text-muted-foreground">
                  {(departmentId && departmentNames.get(departmentId)) || text.staff.admin.noDepartment}
                </span>
              )}
              <span className="mt-1 block text-xs text-muted-foreground sm:@lg:hidden">
                {today.finished} · {finishedLast30Days}
              </span>
            </TableCell>
            <TableCell className="text-right whitespace-normal wrap-anywhere">{openTasks}</TableCell>
            <TableCell className={cn("text-right", overdueTasks > 0 && "font-semibold text-destructive")}>
              {overdueTasks}
            </TableCell>
            <TableCell className={cn("pr-0 text-right", ROOMY)}>{finishedLast30Days}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
