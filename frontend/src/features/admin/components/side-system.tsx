import { cn } from "@/lib/utils";
import { getText } from "@/lib/i18n/server";
import { getIntegrations } from "../queries";

const DOTS = { live: "bg-success", mock: "bg-warning", off: "bg-chart-4" };

/** The state of each outside service at a glance. */
export async function SideSystem() {
  const [{ text }, items] = await Promise.all([getText(), getIntegrations()]);
  return (
    <ul className="grid gap-0.5 text-sm">
      {items.map(({ name, mode }) => (
        <li key={name} className="flex min-h-9 items-center gap-3 px-3">
          <span aria-hidden="true" className={cn("size-2 shrink-0 rounded-full", DOTS[mode])} />
          <span className="min-w-0 flex-1 truncate">{text.staff.admin.services[name]}</span>
          <span className="text-xs text-muted-foreground">{text.staff.admin.modes[mode]}</span>
        </li>
      ))}
    </ul>
  );
}
