import type { CaseSummary, Page } from "@hackfusion/shared";
import type { ListPlace } from "@/components/case-row-link";
import { DueGroups, RowList } from "@/components/due-groups";
import { CaseRow } from "./case-row";
import { MoreCases } from "./more-cases";

/** The cases staff work through. Only open ones have a deadline to sort by. */
export function CaseRows({
  page: { items, nextCursor },
  grouped,
  list,
}: {
  page: Page<CaseSummary>;
  grouped: boolean;
  list: ListPlace;
}) {
  const row = (item: CaseSummary) => <CaseRow item={item} list={list} />;
  return (
    <>
      {grouped ? <DueGroups items={items} row={row} /> : <RowList items={items} row={row} />}
      <MoreCases base={list.path} query={list.query} nextCursor={nextCursor} />
    </>
  );
}
