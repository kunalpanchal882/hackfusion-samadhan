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
      <h2 className="text-xl font-medium">{today.team}</h2>
      <WorkloadTable rows={busiest.slice(0, SHOWN)} />
      {busiest.length > SHOWN && (
        <MoreDetails label={fill(today.showAll, { count: String(busiest.length) })}>
          <WorkloadTable rows={busiest.slice(SHOWN)} />
        </MoreDetails>
      )}
    </section>
  );
}
