import type { ReactNode } from "react";
import { Table, TableBody, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export function DataTable({ label, columns, children }: {
  label: string;
  columns: { label: string; className?: string }[];
  children: ReactNode;
}) {
  return (
    <div className="min-w-0 overflow-hidden rounded-2xl bg-card shadow-soft">
      <Table className="table-fixed [&_td]:px-3 [&_td]:py-3 [&_td]:align-top [&_td]:whitespace-normal [&_td]:wrap-anywhere [&_th]:px-3 [&_th]:whitespace-normal [&_td_button]:h-auto [&_td_button]:min-h-11 [&_td_button]:max-w-full [&_td_button]:whitespace-normal [&_td_button]:wrap-anywhere">
        <caption className="sr-only">{label}</caption>
        <TableHeader>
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
