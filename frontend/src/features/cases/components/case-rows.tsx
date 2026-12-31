import type { CaseSummary, Page } from "@hackfusion/shared";
import type { ListPlace } from "@/components/case-row-link";
import { DueGroups, RowList } from "@/components/due-groups";
import { byProblem } from "@/lib/linked";
import { CaseRow } from "./case-row";
import { LinkedCases } from "./linked-cases";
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
  const problems = byProblem(items, ({ group }) => group);
  const first = problems.map((problem) => problem.first);
  const row = (item: CaseSummary) => {
    const others = problems.find((problem) => problem.first === item)?.others ?? [];
    return (
      <>
        <CaseRow item={item} list={list} />
        {others.length > 0 && <div className="px-4 pb-2"><LinkedCases cases={others} /></div>}
      </>
    );
  };
  return (
    <>
      {grouped ? <DueGroups items={first} row={row} /> : <RowList items={first} row={row} />}
      <MoreCases base={list.path} query={list.query} nextCursor={nextCursor} />
    </>
  );
}
