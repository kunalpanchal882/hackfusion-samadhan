import type { ReactNode } from "react";
import { DataTable } from "@/components/data-table";
import { getText } from "@/lib/i18n/server";
import { attentionFirst } from "../attention-order";
import { type CaseFilter, listCases } from "../queries";
import { CaseCard } from "./case-card";
import { CitizenCaseRow } from "./citizen-case-row";
import { MoreCases } from "./more-cases";

/** A citizen's own complaints. */
export async function CaseList({
  empty,
  view,
  ...query
}: {
  /** Shown instead of an empty list. */
  empty: ReactNode;
  filter: CaseFilter;
  view: "cards" | "table";
  cursor?: string;
}) {
  const [{ items, nextCursor }, { text }] = await Promise.all([listCases(query), getText()]);
  if (items.length === 0) return empty;
  const ordered = query.filter === "all" ? attentionFirst(items) : items;
  return (
    <>
      {view === "cards" ? (
        <ul className="grid items-start gap-3 sm:grid-cols-2">
          {ordered.map((item) => <li key={item.id}><CaseCard item={item} /></li>)}
        </ul>
      ) : (
        <DataTable label={text.cases.title} columns={[
          { label: text.cases.listSubject, className: "w-[56%] sm:w-3/5" },
          { label: text.cases.statusHeading },
        ]}>
          {ordered.map((item) => <CitizenCaseRow key={item.id} item={item} />)}
        </DataTable>
      )}
      <MoreCases base="/complaints" query={{ filter: query.filter, view }} nextCursor={nextCursor} />
    </>
  );
}
