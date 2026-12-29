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
  const ranked = rows.toSorted((a, b) => b.submitted - a.submitted);
  const most = ranked[0]?.submitted ?? 0;
  if (ranked.length === 0) return null;
  return (
    <section className="grid grid-cols-1 gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xl font-semibold">{title}</h2>
        <p className="text-sm text-muted-foreground">{reports.legend}</p>
      </div>
      <Table className="text-base">
        <TableHeader>
          <TableRow>
            <TableHead className="pl-0">{reports.name}</TableHead>
            <TableHead className="text-right">{reports.submitted}</TableHead>
            <TableHead className="text-right">{reports.overdue}</TableHead>
            <TableHead className="text-right">{reports.finished}</TableHead>
            <TableHead className="pr-0 text-right">{reports.onTimeColumn}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {ranked.map((row) => (
            <TableRow key={row.name} className="tabular-nums">
              <TableCell className="w-1/2 min-w-52 py-3 pl-0 whitespace-normal">
                <span className="font-medium">{policyText(row.name, language)}</span>
                <VolumeBar value={row.submitted} overdue={row.overdue} most={most} />
              </TableCell>
              <TableCell className="text-right">{row.submitted}</TableCell>
              <TableCell
                className={cn("text-right", row.overdue > 0 && "font-semibold text-destructive")}
              >
                {row.overdue}
              </TableCell>
              <TableCell className="text-right">{row.finished}</TableCell>
              <TableCell className="pr-0 text-right">
                {row.onTimeShare === null ? "—" : percent.format(row.onTimeShare)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </section>
  );
}
