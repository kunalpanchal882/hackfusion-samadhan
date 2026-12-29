import { fill, formatDate } from "@/lib/i18n/language";
import { getText } from "@/lib/i18n/server";
import { getClock } from "../queries";
import { ClockControls } from "./clock-controls";
import { DeadlineCheck } from "./deadline-check";

export async function DemoClock() {
  const [{ text, language }, clock] = await Promise.all([getText(), getClock()]);
  const { admin } = text.staff;
  return (
    <section className="grid gap-5 rounded-2xl bg-card shadow-soft p-5 md:p-6">
      <div>
        <h2 className="text-xl font-medium">{admin.clock}</h2>
        <p className="mt-1 text-muted-foreground">{admin.clockText}</p>
      </div>
      <p className="text-lg font-semibold">
        {fill(admin.clockNow, { time: formatDate(clock.now, language, true) })}
        {clock.simulated && (
          <span className="ml-3 inline-block rounded-full bg-secondary px-3 py-1 text-xs">
            {admin.simulated}
          </span>
        )}
      </p>
      <div className="flex flex-wrap items-center gap-3">
        {clock.enabled && <ClockControls simulated={clock.simulated} />}
        <DeadlineCheck />
      </div>
      {!clock.enabled && <p className="text-sm">{admin.clockOff}</p>}
    </section>
  );
}
