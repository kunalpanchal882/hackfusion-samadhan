import type { IntegrationStatus } from "@hackfusion/shared";
import { CircleAlertIcon, CircleCheckIcon } from "lucide-react";
import { TextLink } from "@/components/text-link";
import { fill } from "@/lib/i18n/language";
import { getText } from "@/lib/i18n/server";
import { ServiceIcon } from "./service-icon";
import { getIntegrations, getWhatsApp } from "../queries";

/** What an admin has to look at now. Says so when there is nothing. */
export async function Problems() {
  const [{ text }, items, { state }] = await Promise.all([getText(), getIntegrations(), getWhatsApp()]);
  const setupVisible = state !== "off" && state !== "mock" && state !== "connected";
  const { admin } = text.staff;
  const problemOf = ({ mode, failed }: IntegrationStatus) => {
    if (failed > 0) return fill(admin.failedCount, { count: String(failed) });
    return { live: null, mock: admin.testMode, off: admin.notSetUp }[mode];
  };
  const problems = items.flatMap((item) => {
    // The setup panel already explains how to reconnect. Keep delivery failures here.
    if (item.name === "WhatsApp" && setupVisible && !item.failed) return [];
    const problem = problemOf(item);
    return problem ? [{ name: item.name, failed: item.failed, problem }] : [];
  });

  if (problems.length === 0 && setupVisible) return null;
  if (problems.length === 0) {
    return (
      <section className="flex gap-4 rounded-2xl bg-success-tint p-5">
        <CircleCheckIcon className="size-6 shrink-0 text-success" aria-hidden="true" />
        <div>
          <h2 className="text-lg font-semibold">{admin.allGood}</h2>
          <p>{admin.allGoodText}</p>
        </div>
      </section>
    );
  }
  return (
    <section>
      <h2 className="flex items-center gap-2 text-xl font-medium">
        <CircleAlertIcon className="size-5 shrink-0 text-warning" aria-hidden="true" />
        {admin.attention} <span className="text-muted-foreground">{problems.length}</span>
      </h2>
      <ul className="mt-3 divide-y rounded-2xl bg-card px-5 shadow-soft">
        {problems.map(({ name, failed, problem }) => (
          <li key={name} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3">
            <ServiceIcon name={name} />
            <div className="flex min-w-0 flex-1 basis-48 flex-wrap items-center gap-x-3 text-sm">
              <h3 className="font-semibold">{admin.services[name]}</h3>
              <p className="text-muted-foreground">{problem}</p>
            </div>
            {failed > 0 && <TextLink href="/admin/activity?show=failedMessages">{admin.seeFailed}</TextLink>}
          </li>
        ))}
      </ul>
    </section>
  );
}
