import type { MapArea } from "@hackfusion/shared";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDate } from "@/lib/i18n/language";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";
import { cn } from "@/lib/utils";

export async function AreaTable({ areas }: { areas: MapArea[] }) {
  const { text, language } = await getText();
  const { map } = text.staff;
  const rows = areas.toSorted(
    (a, b) =>
      (b.overdueIncidents ?? 0) - (a.overdueIncidents ?? 0) || b.incidents - a.incidents,
  );
  return (
    <Table className="text-base">
      <TableHeader>
        <TableRow>
          <TableHead className="pl-0">{map.place}</TableHead>
          <TableHead className="text-right">{map.problems}</TableHead>
          <TableHead className="text-right">{map.open}</TableHead>
          <TableHead className="pr-0 text-right">{map.overdue}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((area) => (
          <TableRow key={`${area.taluka}-${area.locality}`} className="tabular-nums">
            <TableCell className="py-3 pl-0 whitespace-normal">
              <span className="font-medium">
                {area.taluka
                  ? [area.locality, policyText(area.taluka, language)].filter(Boolean).join(", ")
                  : map.noPlace}
              </span>
              {area.oldestOpenAt && (
                <span className="block text-sm text-muted-foreground">
                  {map.oldest} {formatDate(area.oldestOpenAt, language)}
                </span>
              )}
            </TableCell>
            <TableCell className="text-right">{area.incidents}</TableCell>
            <TableCell className="text-right">{area.openIncidents}</TableCell>
            <TableCell
              className={cn(
                "pr-0 text-right",
                area.overdueIncidents && "font-semibold text-destructive",
              )}
            >
              {area.overdueIncidents ?? "—"}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
