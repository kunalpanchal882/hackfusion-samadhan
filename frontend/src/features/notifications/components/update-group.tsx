import type { InboxItem } from "@hackfusion/shared";
import { BellIcon, ClipboardListIcon } from "lucide-react";
import type { Route } from "next";
import { MoreDetails } from "@/components/more-details";
import { fill, formatDate } from "@/lib/i18n/language";
import { policyText } from "@/lib/i18n/policy-text";
import { TableCell, TableRow } from "@/components/ui/table";
import { getText } from "@/lib/i18n/server";
import type { UpdateGroup as Group } from "../group-updates";
import { UpdateLink } from "./update-link";

/** The newest update of one complaint, with the earlier ones folded away. */
export async function UpdateGroup({
  group: { about, items, unread },
  hrefOf,
  place,
}: {
  group: Group;
  place?: string | null;
  hrefOf: (item: InboxItem) => Route;
}) {
  const { text, language } = await getText();
  const [newest, ...earlier] = items;
  const link = (item: InboxItem, ids: string[]) => (
    <UpdateLink
      unreadIds={ids}
      href={hrefOf(item)}
      title={item.title}
      body={item.body}
      date={formatDate(item.createdAt, language, true)}
    />
  );
  return (
    <TableRow role="row" className="hover:bg-transparent max-md:block">
      <TableCell role="cell" className="px-4 pt-4 align-top whitespace-normal max-md:block md:px-5 md:pt-5">
        <div className="flex items-start gap-2.5">
          <span className="shrink-0 rounded-lg bg-brand-tint p-1.5 text-primary">
            {about
              ? <ClipboardListIcon className="size-4" aria-hidden="true" />
              : <BellIcon className="size-4" aria-hidden="true" />}
          </span>
          <div className="self-center wrap-anywhere">
            <p className="font-semibold">
              {about?.subcategory ? policyText(about.subcategory, language)
                : about ? text.cases.untitled : text.updates.general}
            </p>
            {(place || about?.reference) && (
              <p className="mt-0.5 text-xs text-muted-foreground">
                {[place, about?.reference].filter(Boolean).join(" · ")}
              </p>
            )}
          </div>
        </div>
      </TableCell>
      <TableCell role="cell" className="px-4 py-1 align-top whitespace-normal max-md:block md:px-5 md:py-2">
        {link(newest, unread)}
        {earlier.length > 0 && (
          <MoreDetails label={fill(text.updates.earlier, { count: String(earlier.length) })}>
            <ul className="divide-y border-t">
              {earlier.map((item) => (
                <li key={item.id}>{link(item, item.readAt ? [] : [item.id])}</li>
              ))}
            </ul>
          </MoreDetails>
        )}
      </TableCell>
    </TableRow>
  );
}
