import { CableIcon } from "lucide-react";
import { MoreDetails } from "@/components/more-details";
import { getText } from "@/lib/i18n/server";
import { getIntegrations, getWhatsApp } from "../queries";
import { ServiceIcon } from "./service-icon";

export async function Connections({ compact = false }: { compact?: boolean }) {
  const [{ text }, items, { state }] = await Promise.all([getText(), getIntegrations(), getWhatsApp()]);
  const { admin } = text.staff;
  const details = items.filter(({ detail }) => detail);
  return (
    <section className="@container">
      {!compact && <h2 className="flex items-center gap-2 text-xl font-medium">
        <CableIcon aria-hidden="true" className="size-5 text-primary" />
        {admin.serviceTitle}
      </h2>}
      <ul className="mt-3 grid grid-cols-2 gap-3 @2xl:grid-cols-3 @4xl:grid-cols-4">
        {items.map(({ name, mode }) => {
          // A live WhatsApp integration can still have an unlinked phone.
          const setup = name === "WhatsApp" && state !== "connected" && state !== "mock" && state !== "off";
          const status = setup ? admin.whatsapp.states[state] : admin.modes[mode];
          return (
            <li key={name} className="flex flex-wrap items-center gap-3 rounded-2xl bg-card p-4 shadow-soft">
              <span className="grid size-10 place-items-center rounded-xl bg-muted">
                <ServiceIcon name={name} />
              </span>
              <div className="min-w-0 flex-1 basis-24 wrap-anywhere">
                <h3 className="font-medium">{admin.services[name]}</h3>
                <p className={mode === "live" && !setup ? "text-sm text-success" : "text-sm text-warning"}>
                  {status}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
      {details.length > 0 && (
        <MoreDetails label={admin.details}>
          <dl className="divide-y rounded-2xl bg-card px-5 shadow-soft">
            {details.map(({ name, detail }) => (
              <div key={name} className="flex flex-wrap justify-between gap-2 py-3 text-sm">
                <dt className="font-semibold">{admin.services[name]}</dt>
                <dd className="wrap-anywhere text-muted-foreground">{detail}</dd>
              </div>
            ))}
          </dl>
        </MoreDetails>
      )}
    </section>
  );
}
