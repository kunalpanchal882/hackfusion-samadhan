import type { ReactNode } from "react";
import { type CaseFilter, listCases } from "../queries";
import { CaseCard } from "./case-card";
import { MoreCases } from "./more-cases";

/** A citizen's own complaints. */
export async function CaseList({
  empty,
  ...query
}: {
  /** Shown instead of an empty list. */
  empty: ReactNode;
  filter: CaseFilter;
  cursor?: string;
}) {
  const { items, nextCursor } = await listCases(query);
  if (items.length === 0) return empty;
  return (
    <>
      <ul className="stagger-in grid gap-4 lg:grid-cols-2">
        {items.map((item) => (
          <li key={item.id}>
            <CaseCard item={item} />
          </li>
        ))}
      </ul>
      <MoreCases
        base="/complaints"
        query={{ filter: query.filter }}
        nextCursor={nextCursor}
      />
    </>
  );
}
