import { TableCell, TableRow } from "@/components/ui/table";
import type { ReactNode } from "react";

/** One line of a log: what happened, who did it and when. */
export function ActivityRow({
  title,
  details,
  date,
  children,
}: {
  title: ReactNode;
  date: string;
  details: (string | null | undefined | false)[];
  children?: ReactNode;
}) {
  return (
    <TableRow>
      <TableCell>
        <p className="font-medium break-words">{title}</p>
        <p className="mt-0.5 text-sm break-words text-muted-foreground">
          {details.filter(Boolean).join(" · ")}
        </p>
        {children && <div className="mt-2">{children}</div>}
      </TableCell>
      <TableCell className="text-xs text-muted-foreground">{date}</TableCell>
    </TableRow>
  );
}
