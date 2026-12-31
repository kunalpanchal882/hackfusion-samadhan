import { UsersRoundIcon } from "lucide-react";
import { MoreDetails } from "@/components/more-details";
import { WorkloadTable } from "@/components/workload-table";
import { fill } from "@/lib/i18n/language";
import { getText } from "@/lib/i18n/server";
import { getWorkload } from "../queries";

const SHOWN = 4;

/** Who has how much, before the tasks that have to be given to someone. */
export async function Team() {
  const [{ text }, rows] = await Promise.all([getText(), getWorkload()]);
  if (rows.length === 0) return null;
  const busiest = rows.toSorted(
    (a, b) => b.overdueTasks - a.overdueTasks || b.openTasks - a.openTasks,
  );
  const { today } = text.staff;
  return (
    <section className="grid grid-cols-1 gap-2">
      <h2 className="flex items-center gap-2 text-xl font-medium">
        <UsersRoundIcon aria-hidden="true" className="size-5 text-primary" />
        {today.team}
      </h2>
      <div className="rounded-2xl bg-card px-3 py-1 shadow-soft">
        <WorkloadTable rows={busiest.slice(0, SHOWN)} />
      </div>
      {busiest.length > SHOWN && (
        <MoreDetails label={fill(today.showAll, { count: String(busiest.length) })}>
          <WorkloadTable rows={busiest.slice(SHOWN)} />
        </MoreDetails>
      )}
    </section>
  );
}
