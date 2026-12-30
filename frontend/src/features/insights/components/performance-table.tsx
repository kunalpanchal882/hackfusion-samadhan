import type { Performance } from "@hackfusion/shared";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { LANGUAGES } from "@/lib/i18n/language";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";
import { cn } from "@/lib/utils";
import { ENOUGH_CASES, judgedCases } from "../on-time";
import { RowNumbers } from "./row-numbers";
import { VolumeBar } from "./volume-bar";

/** Ranked by volume. The bar shows the size at a glance, and the columns give exact values. */
export async function PerformanceTable({
  title,
  rows,
}: {
  title: string;
  rows: ({ name: string } & Performance)[];
}) {
  const { text, language } = await getText();
  const { reports } = text.staff;
  const percent = new Intl.NumberFormat(LANGUAGES[language].locale, { style: "percent" });
  const onTime = (row: Performance) => {
    if (row.onTimeShare === null) return "—";
    const judged = judgedCases(row);
    return judged < ENOUGH_CASES
      ? `${Math.round(row.onTimeShare * judged)}/${judged}`
      : percent.format(row.onTimeShare);
  };
  const ranked = rows.toSorted((a, b) => b.submitted - a.submitted);
  const most = ranked[0]?.submitted ?? 0;
  if (ranked.length === 0) return null;
  return (
    <section className="grid grid-cols-1 gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xl font-medium">{title}</h2>
        <p className="text-sm text-muted-foreground">{reports.legend}</p>
      </div>
      <Table className="text-base">
        <TableHeader>
          <TableRow>
            <TableHead className="pl-0">{reports.name}</TableHead>
            <TableHead className="text-right max-sm:hidden">{reports.submitted}</TableHead>
            <TableHead className="text-right max-sm:hidden">{reports.overdue}</TableHead>
            <TableHead className="text-right max-sm:hidden">{reports.finished}</TableHead>
            <TableHead className="pr-0 text-right max-sm:hidden">{reports.onTimeColumn}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {ranked.map((row) => (
            <TableRow key={row.name} className="tabular-nums">
              <TableCell className="py-3 pl-0 sm:w-1/2 sm:min-w-52 whitespace-normal">
                <span className="font-medium">{policyText(row.name, language)}</span>
                <VolumeBar value={row.submitted} overdue={row.overdue} most={most} />
                <RowNumbers
                  numbers={[
                    [reports.submitted, row.submitted],
                    [reports.overdue, row.overdue],
                    [reports.finished, row.finished],
                    [reports.onTimeColumn, onTime(row)],
                  ]}
                />
              </TableCell>
              <TableCell className="text-right max-sm:hidden">{row.submitted}</TableCell>
              <TableCell
                className={cn("text-right max-sm:hidden", row.overdue > 0 && "font-semibold text-destructive")}
              >
                {row.overdue}
              </TableCell>
              <TableCell className="text-right max-sm:hidden">{row.finished}</TableCell>
              <TableCell className="pr-0 text-right max-sm:hidden">{onTime(row)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </section>
  );
}
