import { WorkloadTable } from "@/components/workload-table";
import { getText } from "@/lib/i18n/server";
import { getWorkload } from "../queries";

export async function Team() {
  const [{ text }, rows] = await Promise.all([getText(), getWorkload()]);
  if (rows.length === 0) return null;
  return (
    <section className="grid grid-cols-1 gap-3">
      <h2 className="text-xl font-semibold">{text.staff.today.team}</h2>
      <WorkloadTable rows={rows} />
    </section>
  );
}
