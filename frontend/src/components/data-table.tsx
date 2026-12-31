import type { ReactNode } from "react";
import { Table, TableBody, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

/** A table on wide screens. On a phone every row stacks its cells, so nothing is squeezed into columns. */
const STACKED =
  "max-md:block max-md:[&_tbody]:block max-md:[&_tr]:block max-md:[&_td:not(.hidden)]:block max-md:[&_td:first-child]:pb-1 max-md:[&_td:last-child]:pt-1";

export function DataTable({ label, columns, children }: {
  label: string;
  columns: { label: string; className?: string }[];
  children: ReactNode;
}) {
  return (
    <div className="min-w-0 overflow-hidden rounded-2xl bg-card shadow-soft">
      <Table role="table" className={cn(STACKED, "table-fixed [&_td]:px-3 [&_td]:py-3 [&_td]:align-top [&_td]:whitespace-normal [&_td]:wrap-anywhere [&_th]:px-3 [&_th]:whitespace-normal [&_td_button]:h-auto [&_td_button]:min-h-11 [&_td_button]:max-w-full [&_td_button]:whitespace-normal [&_td_button]:wrap-anywhere")}>
        <caption className="sr-only">{label}</caption>
        <TableHeader className="max-md:sr-only">
          <TableRow className="bg-muted">
            {columns.map(({ label, className }) => (
              <TableHead key={label} scope="col" className={className}>{label}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>{children}</TableBody>
      </Table>
    </div>
  );
}
