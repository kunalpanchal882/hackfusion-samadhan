import type { Route } from "next";
import { LinkButton } from "@/components/link-button";
import type { ReactNode } from "react";
import { getText } from "@/lib/i18n/server";
import { type CaseFilter, listCases } from "../queries";
import { CaseCard } from "./case-card";

export async function CaseList({
  base,
  empty,
  ...query
}: {
  base: "/complaints" | "/work/cases";
  /** Shown instead of an empty list. */
  empty: ReactNode;
  filter: CaseFilter;
  taluka?: string;
  cursor?: string;
}) {
  const [{ text }, { items, nextCursor }] = await Promise.all([getText(), listCases(query)]);
  if (items.length === 0) return empty;
  const { filter, taluka } = query;
  return (
    <>
      <ul className="stagger-in grid gap-x-4 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {items.map((item) => (
          <li key={item.id}>
            <CaseCard item={item} base={base} />
          </li>
        ))}
      </ul>
      {nextCursor && (
        <LinkButton
          href={{
            pathname: base as Route,
            query: { filter, ...(taluka && { taluka }), cursor: nextCursor },
          }}
          variant="outline"
          className="mt-6"
        >
          {text.common.more}
        </LinkButton>
      )}
    </>
  );
}
