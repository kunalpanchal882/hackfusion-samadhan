import type { CaseSummary } from "@hackfusion/shared";
import { ChevronRightIcon } from "lucide-react";
import Link from "next/link";
import { TableCell, TableRow } from "@/components/ui/table";
import { CitizenCaseStatus } from "./citizen-case-status";
import { CitizenCaseSummary } from "./citizen-case-summary";

export function CitizenCaseRow({ item }: { item: CaseSummary }) {
  return (
    <TableRow>
      <TableCell>
        <Link href={`/complaints/${item.id}`} className="flex min-h-11 items-start justify-between gap-1.5 rounded-md hover:underline">
          <CitizenCaseSummary item={item} />
          <ChevronRightIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </Link>
      </TableCell>
      <TableCell><CitizenCaseStatus item={item} linkAction /></TableCell>
    </TableRow>
  );
}
