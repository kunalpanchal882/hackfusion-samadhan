import type { IntegrationStatus } from "@hackfusion/shared";
import { CircleCheckIcon, CircleDashedIcon, FlaskConicalIcon } from "lucide-react";
import { getText } from "@/lib/i18n/server";
import { getIntegrations } from "../queries";

const ICONS: Record<IntegrationStatus["mode"], typeof CircleCheckIcon> = {
  live: CircleCheckIcon,
  mock: FlaskConicalIcon,
  off: CircleDashedIcon,
};

/** Which outside services can be reached. Product names and details stay in English. */
export async function Connections() {
  const [{ text }, items] = await Promise.all([getText(), getIntegrations()]);
  const { admin } = text.staff;
  return (
    <section className="grid grid-cols-1 gap-4">
      <h2 className="text-xl font-medium">{admin.connections}</h2>
      <ul className="stagger-in grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map(({ name, mode, detail }) => {
          const Icon = ICONS[mode];
          return (
            <li key={name} className="flex gap-4 rounded-2xl bg-card shadow-soft p-5">
              <Icon
                className={mode === "live" ? "size-6 shrink-0 text-success" : "size-6 shrink-0"}
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <div className="min-w-0">
                <h3 className="font-semibold">{name}</h3>
                <p className="text-sm">{admin.modes[mode]}</p>
                {detail && (
                  <p className="mt-1 text-sm break-words text-muted-foreground">{detail}</p>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
