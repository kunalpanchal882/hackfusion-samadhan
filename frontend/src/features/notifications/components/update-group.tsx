import type { InboxItem } from "@hackfusion/shared";
import type { Route } from "next";
import { MoreDetails } from "@/components/more-details";
import { fill, formatDate } from "@/lib/i18n/language";
import { policyText } from "@/lib/i18n/policy-text";
import { getText } from "@/lib/i18n/server";
import type { UpdateGroup as Group } from "../group-updates";
import { UpdateLink } from "./update-link";

/** The newest update of one complaint, with the earlier ones folded away. */
export async function UpdateGroup({
  group: { about, items, unread },
  hrefOf,
}: {
  group: Group;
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
    <section className="rounded-2xl bg-card p-4 shadow-soft md:p-5">
      <h2 className="text-sm text-muted-foreground">
        {about ? (
          <>
            {about.subcategory ? policyText(about.subcategory, language) : text.cases.untitled}{" "}
            <span className="whitespace-nowrap">{about.reference}</span>
          </>
        ) : (
          text.updates.general
        )}
      </h2>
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
    </section>
  );
}
