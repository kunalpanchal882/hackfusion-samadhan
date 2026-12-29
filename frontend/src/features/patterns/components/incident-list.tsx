import type { Incident } from "@hackfusion/shared";
import { LayersIcon } from "lucide-react";
import Link from "next/link";
import { EmptyPanel } from "@/components/empty-panel";
import { fill, formatDate } from "@/lib/i18n/language";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";
import { listIncidents } from "../queries";
import { UnlinkReport } from "./unlink-report";

/** Problems with several reports, which are fixed once. */
export async function IncidentList() {
  const [{ text, language }, incidents] = await Promise.all([getText(), listIncidents()]);
  const { patterns } = text.staff;

  const card = ({ id, summary, locality, taluka, startedAt, reports }: Incident) => (
    <li key={id} className="rounded-2xl bg-card shadow-soft p-5">
      <h3 className="font-semibold break-words">{summary}</h3>
      <p className="mt-1 text-sm text-muted-foreground">
        {[
          locality,
          policyText(taluka, language),
          formatDate(startedAt, language),
          fill(patterns.reports, { count: String(reports.length) }),
        ]
          .filter(Boolean)
          .join(" · ")}
      </p>
      <ul className="mt-3 divide-y border-t">
        {reports.map((report) => (
          <li key={report.id} className="flex flex-wrap items-center justify-between gap-2 py-1">
            <Link
              href={`/work/cases/${report.id}`}
              className="flex min-h-11 items-center font-medium underline underline-offset-4"
            >
              {report.reference}
            </Link>
            <UnlinkReport incidentId={id} caseId={report.id} />
          </li>
        ))}
      </ul>
    </li>
  );

  return (
    <section className="grid grid-cols-1 gap-4">
      <h2 className="text-xl font-medium">{patterns.incidents}</h2>
      {incidents.length > 0 ? (
        <ul className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
          {incidents.map(card)}
        </ul>
      ) : (
        <EmptyPanel Icon={LayersIcon} title={patterns.noneIncidents} />
      )}
    </section>
  );
}
