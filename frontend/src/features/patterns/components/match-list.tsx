import { GitCompareArrowsIcon } from "lucide-react";
import type { DuplicateMatch, MatchedReport } from "@hackfusion/shared";
import { DataTable } from "@/components/data-table";
import { TableCell, TableRow } from "@/components/ui/table";
import Link from "next/link";
import { fill, formatDate } from "@/lib/i18n/language";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";
import { listMatches } from "../queries";
import { MatchDecision } from "./match-decision";

const VERY_ALIKE = 0.9;

/** Two reports side by side. Only a person decides that they are one problem. */
export async function MatchList() {
  const [{ text, language }, matches] = await Promise.all([getText(), listMatches()]);
  const { patterns } = text.staff;

  const report = (item: MatchedReport) => (
    <Link
      key={item.id}
      href={`/work/cases/${item.id}`}
      className="block text-link hover:underline hover:underline-offset-4"
    >
      <p className="line-clamp-3 wrap-anywhere">{item.description ?? "—"}</p>
      <p className="mt-2 text-sm text-muted-foreground">
        {[
          item.reference,
          item.locality,
          item.taluka && policyText(item.taluka, language),
          item.submittedAt && formatDate(item.submittedAt, language),
        ]
          .filter(Boolean)
          .join(" · ")}
      </p>
    </Link>
  );

  /** Why the two were put side by side, in words. */
  const reasonOf = ({ likeness, samePlace, hoursApart }: DuplicateMatch) =>
    [
      patterns.likeness[likeness >= VERY_ALIKE ? "high" : "medium"],
      samePlace ? patterns.samePlace : patterns.maybePlace,
      hoursApart < 1
        ? patterns.withinHour
        : hoursApart < 48
          ? fill(patterns.hoursApart, { count: String(hoursApart) })
          : fill(patterns.daysApart, { count: String(Math.round(hoursApart / 24)) }),
    ].join(" · ");

  const row = (match: DuplicateMatch) => (
    <TableRow key={match.sourceId + "-" + match.candidateId}>
      <TableCell>
        <div className="grid gap-3 md:grid-cols-2 md:divide-x md:[&>*:first-child]:pr-3">{match.reports.map(report)}</div>
      </TableCell>
      <TableCell>
        <p className="mb-2 text-sm text-muted-foreground">{reasonOf(match)}</p>
        <MatchDecision sourceId={match.sourceId} candidateId={match.candidateId} />
      </TableCell>
    </TableRow>
  );

  return (
    <section className="grid grid-cols-1 gap-4">
      <div>
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <GitCompareArrowsIcon className="size-5 shrink-0 text-primary" aria-hidden="true" />
          {patterns.related} ({matches.length})
        </h2>
        <p className="mt-1 text-muted-foreground">{patterns.relatedText}</p>
      </div>
      {matches.length > 0 ? (
        <DataTable label={patterns.related} columns={[
          { label: patterns.related, className: "w-[55%] md:w-2/3" },
          { label: text.staff.case.actions },
        ]}>{matches.map(row)}</DataTable>
      ) : (
        <p className="rounded-xl bg-card p-4 text-sm">{patterns.noneRelated}</p>
      )}
    </section>
  );
}
