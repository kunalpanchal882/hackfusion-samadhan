import type { OfficerWorkload } from "@hackfusion/shared";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getText } from "@/lib/i18n/server";
import { cn } from "@/lib/utils";

/** Left out where the column would be cut off. */
const ROOMY = "max-sm:hidden @max-lg:hidden";

export async function WorkloadTable({ rows }: { rows: OfficerWorkload[] }) {
  const { text } = await getText();
  const { today, task } = text.staff;
  return (
    <Table className="text-base">
      <TableHeader>
        <TableRow>
          <TableHead className="pl-0">{task.officer}</TableHead>
          <TableHead className="text-right">{today.open}</TableHead>
          <TableHead className="text-right">{today.overdue}</TableHead>
          <TableHead className={cn("pr-0 text-right", ROOMY)}>{today.finished}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map(({ officer, openTasks, overdueTasks, finishedLast30Days }) => (
          <TableRow key={officer.id} className="h-14 tabular-nums">
            <TableCell className="pl-0 font-medium">{officer.name ?? "—"}</TableCell>
            <TableCell className="text-right">{openTasks}</TableCell>
            <TableCell
              className={cn("text-right", overdueTasks > 0 && "font-semibold text-destructive")}
            >
              {overdueTasks}
            </TableCell>
            <TableCell className={cn("pr-0 text-right", ROOMY)}>{finishedLast30Days}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
