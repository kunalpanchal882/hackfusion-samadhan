import type { DuplicateMatch, MatchedReport } from "@hackfusion/shared";
import { LinkIcon } from "lucide-react";
import Link from "next/link";
import { EmptyPanel } from "@/components/empty-panel";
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
      className="block rounded-lg bg-muted p-4 transition-colors duration-200 hover:bg-secondary"
    >
      <p className="line-clamp-3 break-words">{item.description ?? "—"}</p>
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

  const card = (match: DuplicateMatch) => (
    <li key={`${match.sourceId}-${match.candidateId}`} className="grid gap-4 rounded-2xl bg-card shadow-soft p-5">
      <div className="grid gap-3 md:grid-cols-2">{match.reports.map(report)}</div>
      <p className="text-sm">{reasonOf(match)}</p>
      <MatchDecision sourceId={match.sourceId} candidateId={match.candidateId} />
    </li>
  );

  return (
    <section className="grid grid-cols-1 gap-4">
      <div>
        <h2 className="text-xl font-medium">{patterns.related}</h2>
        <p className="mt-1 text-muted-foreground">{patterns.relatedText}</p>
      </div>
      {matches.length > 0 ? (
        <ul className="stagger-in grid grid-cols-1 gap-4">{matches.map(card)}</ul>
      ) : (
        <EmptyPanel Icon={LinkIcon} title={patterns.noneRelated} />
      )}
    </section>
  );
}
