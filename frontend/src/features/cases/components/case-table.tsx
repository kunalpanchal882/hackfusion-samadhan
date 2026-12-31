import type { CaseSummary, Page } from "@hackfusion/shared";
import Link from "next/link";
import { PriorityLabel } from "@/components/priority-label";
import { GroupBadge } from "@/components/group-badge";
import { StatusBadge } from "@/components/status-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { policyText } from "@/lib/i18n/policy-text";
import { byProblem } from "@/lib/linked";
import { involvedDepartments } from "@/lib/involved";
import { getText } from "@/lib/i18n/server";
import { DueDate } from "./due-date";
import { LinkedCases } from "./linked-cases";
import { ReviewSummary } from "./review-summary";
import { MoreCases } from "./more-cases";

export async function CaseTable({ page, query }: { page: Page<CaseSummary>; query: Record<string, string> }) {
  const { text, language } = await getText();
  const { cases, staff } = text;
  return (
    <>
      <div className="overflow-hidden rounded-2xl bg-card p-2 shadow-soft [&_[data-slot=table-container]]:rounded-xl">
        <Table className="table-fixed [&_td]:px-3 [&_td]:py-4 [&_td]:whitespace-normal [&_td]:wrap-anywhere [&_th]:px-3 [&_th]:py-3 [&_th]:whitespace-normal">
          <caption className="sr-only">{staff.nav.cases}</caption>
          <TableHeader>
            <TableRow className="bg-muted text-muted-foreground">
              <TableHead className="w-[29%]">{cases.reference}</TableHead>
              <TableHead>{cases.department}</TableHead>
              <TableHead>{cases.statusHeading}</TableHead>
              <TableHead className="w-[15%]">{staff.case.priority}</TableHead>
              <TableHead>{cases.deadline}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {byProblem(page.items, ({ group }) => group).map(({ first: item, others }) => (
              <TableRow key={item.id} className="hover:bg-muted">
                <TableCell>
                  <Link href={`/work/cases/${item.id}`} className="grid min-h-11 gap-1 text-link hover:underline">
                    <span className="font-semibold">
                      {item.category ? policyText(item.category.subcategory, language) : cases.untitled}
                    </span>
                    <span className="text-xs text-muted-foreground">{item.reference}</span>
                  </Link>
                  <GroupBadge group={item.group} />
                  <LinkedCases cases={others} />
                </TableCell>
                <TableCell>
                  {item.department ? (
                    <ul className="grid gap-1">
                      {involvedDepartments(item).map(({ id, name }) => <li key={id}>{policyText(name, language)}</li>)}
                    </ul>
                  ) : "—"}
                  <ReviewSummary item={item} />
                </TableCell>
                <TableCell><StatusBadge status={item.status} forStaff /></TableCell>
                <TableCell>{item.priority ? <PriorityLabel priority={item.priority} /> : "—"}</TableCell>
                <TableCell>
                  {item.dueAt && !["RESOLVED", "CLOSED", "CANCELLED"].includes(item.status)
                    ? <DueDate item={item} /> : "—"}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <MoreCases base="/work/cases" query={query} nextCursor={page.nextCursor} />
    </>
  );
}
