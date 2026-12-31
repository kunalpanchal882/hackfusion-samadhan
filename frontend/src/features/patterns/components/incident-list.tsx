import type { Incident } from "@hackfusion/shared";
import { LayersIcon } from "lucide-react";
import Link from "next/link";
import { DataTable } from "@/components/data-table";
import { MoreDetails } from "@/components/more-details";
import { TableCell, TableRow } from "@/components/ui/table";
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

  const row = ({ id, summary, locality, taluka, startedAt, reports }: Incident) => (
    <TableRow key={id}>
      <TableCell>
        <h3 className="font-semibold break-words">{summary}</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          {[
            locality,
            policyText(taluka, language),
            formatDate(startedAt, language),
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </TableCell>
      <TableCell>
        <MoreDetails label={fill(patterns.reports, { count: String(reports.length) })}>
          <ul className="divide-y border-t">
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
        </MoreDetails>
      </TableCell>
    </TableRow>
  );

  return (
    <section className="grid grid-cols-1 gap-4">
      <h2 className="flex items-center gap-2 text-lg font-semibold"><LayersIcon className="size-5 shrink-0 text-primary" aria-hidden="true" />{patterns.incidents}</h2>
      {incidents.length > 0 ? (
        <DataTable label={patterns.incidents} columns={[
          { label: patterns.incidents, className: "w-1/2" },
          { label: text.cases.title },
        ]}>{incidents.map(row)}</DataTable>
      ) : (
        <EmptyPanel Icon={LayersIcon} title={patterns.noneIncidents} />
      )}
    </section>
  );
}
