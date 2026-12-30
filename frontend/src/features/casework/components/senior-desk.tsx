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
import { getSeniorOverview } from "../queries";
import type { Viewer } from "../task-access";
import { DecideNow } from "./decide-now";
import { TaskGrid } from "./task-grid";

/** Decisions only a senior officer can make, then the state of every department. */
export async function SeniorDesk({
  viewer,
  openCase,
}: {
  viewer: Viewer;
  openCase?: string;
}) {
  const [{ text, language }, overview] = await Promise.all([getText(), getSeniorOverview()]);
  const { today, admin } = text.staff;
  const busy = overview.departments
    .filter(({ openTasks }) => openTasks > 0)
    .toSorted((a, b) => b.overdueTasks - a.overdueTasks || b.openTasks - a.openTasks);
  return (
    <>
      {overview.stoppedTransfers.length > 0 && (
        <section className="grid grid-cols-1 gap-4">
          <div>
            <h2 className="text-xl font-medium">{today.stopped}</h2>
            <p className="mt-1 text-muted-foreground">{today.stoppedText}</p>
          </div>
          <TaskGrid tasks={overview.stoppedTransfers} viewer={viewer} />
        </section>
      )}
      <DecideNow
        // A case in several lists keeps the reason of the last one.
        cases={[
          ...overview.escalatedCases,
          ...overview.needsIntervention,
          ...overview.disputedPlans,
        ]}
        openCase={openCase}
      />
      {busy.length > 0 && (
        <section className="grid grid-cols-1 gap-3">
          <h2 className="text-xl font-medium">{today.departments}</h2>
          <Table className="text-base">
            <TableHeader>
              <TableRow>
                <TableHead className="pl-0">{admin.department}</TableHead>
                <TableHead className="text-right">{today.open}</TableHead>
                <TableHead className="pr-0 text-right">{today.overdue}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {busy.map(({ id, name, openTasks, overdueTasks }) => (
                <TableRow key={id} className="h-14 tabular-nums">
                  <TableCell className="pl-0 font-medium whitespace-normal">
                    {policyText(name, language)}
                  </TableCell>
                  <TableCell className="text-right">{openTasks}</TableCell>
                  <TableCell
                    className={cn(
                      "pr-0 text-right",
                      overdueTasks > 0 && "font-semibold text-destructive",
                    )}
                  >
                    {overdueTasks}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </section>
      )}
    </>
  );
}
