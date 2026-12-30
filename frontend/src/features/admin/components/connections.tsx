import type { IntegrationStatus } from "@hackfusion/shared";
import { CircleCheckIcon, CircleDashedIcon, FlaskConicalIcon } from "lucide-react";
import { MoreDetails } from "@/components/more-details";
import { getText } from "@/lib/i18n/server";
import { getIntegrations } from "../queries";

const ICONS: Record<IntegrationStatus["mode"], typeof CircleCheckIcon> = {
  live: CircleCheckIcon,
  mock: FlaskConicalIcon,
  off: CircleDashedIcon,
};

/** Every outside service with its details. The details are technical and stay in English. */
export async function Connections() {
  const [{ text }, items] = await Promise.all([getText(), getIntegrations()]);
  const { admin } = text.staff;
  return (
    <MoreDetails label={admin.allConnections}>
      <ul className="mt-2 divide-y rounded-2xl bg-card px-5 shadow-soft">
        {items.map(({ name, mode, detail }) => {
          const Icon = ICONS[mode];
          return (
            <li key={name} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
              <Icon
                className={mode === "live" ? "size-5 shrink-0 text-success" : "size-5 shrink-0"}
                aria-hidden="true"
              />
              <h3 className="min-w-0 flex-1 basis-40 font-medium">{admin.services[name]}</h3>
              {detail && <p className="text-sm break-words text-muted-foreground">{detail}</p>}
              <p className="text-sm">{admin.modes[mode]}</p>
            </li>
          );
        })}
      </ul>
    </MoreDetails>
  );
}
