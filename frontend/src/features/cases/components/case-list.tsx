import { InboxIcon } from "lucide-react";
import { LinkButton } from "@/components/link-button";
import { getText } from "@/lib/i18n/server";
import { type CaseFilter, listCases } from "../queries";
import { CaseCard } from "./case-card";

export async function CaseList({
  filter,
  cursor,
}: {
  filter: CaseFilter;
  cursor?: string;
}) {
  const [{ text }, { items, nextCursor }] = await Promise.all([
    getText(),
    listCases(filter, cursor),
  ]);
  if (items.length === 0) {
    return (
      <div className="grid justify-items-center gap-3 rounded-xl bg-muted px-6 py-12 text-center">
        <InboxIcon className="size-7" aria-hidden="true" />
        <h2 className="text-lg font-semibold">{text.cases.emptyTitle}</h2>
        <p className="max-w-sm text-muted-foreground">{text.cases.empty}</p>
        <LinkButton href="/report" className="mt-2">
          {text.report.title}
        </LinkButton>
      </div>
    );
  }
  return (
    <>
      <ul className="stagger-in grid gap-x-4 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {items.map((item) => (
          <li key={item.id}>
            <CaseCard item={item} />
          </li>
        ))}
      </ul>
      {nextCursor && (
        <LinkButton
          href={{ pathname: "/complaints", query: { filter, cursor: nextCursor } }} variant="outline" className="mt-6"
        >
          {text.common.more}
        </LinkButton>
      )}
    </>
  );
}
