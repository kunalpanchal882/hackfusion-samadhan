import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";
import { cn } from "@/lib/utils";
import type { SeniorOfficerOverview } from "@hackfusion/shared";
import { Building2Icon } from "lucide-react";

export async function DepartmentWorkload({ departments }: { departments: SeniorOfficerOverview["departments"] }) {
  const { text, language } = await getText();
  const { today, admin } = text.staff;
  const busy = departments.filter(({ openTasks }) => openTasks > 0)
    .toSorted((a, b) => b.overdueTasks - a.overdueTasks || b.openTasks - a.openTasks);
  if (busy.length === 0) return <p className="text-sm text-muted-foreground">{today.none}</p>;
  return (
    <section className="grid grid-cols-1 gap-3">
      <h2 className="flex items-center gap-2 text-xl font-medium">
        <Building2Icon className="size-5 text-primary" aria-hidden="true" />
        {today.departmentWorkload}
      </h2>
      <div className="overflow-hidden rounded-2xl shadow-soft">
        <Table className="table-fixed bg-card text-sm">
          <TableHeader>
            <TableRow>
              <TableHead className="w-1/2 ps-3 whitespace-normal wrap-anywhere">{admin.department}</TableHead>
              <TableHead className="text-right whitespace-normal wrap-anywhere">{today.open}</TableHead>
              <TableHead className="pe-3 text-right whitespace-normal wrap-anywhere">{today.overdue}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {busy.map(({ id, name, openTasks, overdueTasks }) => (
              <TableRow key={id} className="h-14 tabular-nums">
                <TableCell className="ps-3 font-medium whitespace-normal wrap-anywhere">
                  {policyText(name, language)}
                </TableCell>
                <TableCell className="text-right">{openTasks}</TableCell>
                <TableCell
                  className={cn(
                    "pe-3 text-right",
                    overdueTasks > 0 && "font-semibold text-destructive",
                  )}
                >
                  {overdueTasks}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </section>
  );
}
