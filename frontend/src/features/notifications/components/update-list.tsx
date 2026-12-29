import { BellIcon } from "lucide-react";
import { LinkButton } from "@/components/link-button";
import { formatDate } from "@/lib/i18n/language";
import { getText } from "@/lib/i18n/server";
import { listUpdates } from "../queries";
import { MarkAllRead } from "./mark-all-read";
import { UpdateLink } from "./update-link";

export async function UpdateList({ cursor }: { cursor?: string }) {
  const [{ text, language }, { items, nextCursor }] = await Promise.all([
    getText(),
    listUpdates(cursor),
  ]);
  if (items.length === 0) {
    return (
      <div className="mt-8 grid justify-items-center gap-3 rounded-xl bg-muted px-6 py-12 text-center">
        <BellIcon className="size-7" aria-hidden="true" />
        <h2 className="text-lg font-semibold">{text.updates.emptyTitle}</h2>
        <p className="max-w-sm text-muted-foreground">{text.updates.empty}</p>
      </div>
    );
  }
  return (
    <>
      {items.some(({ readAt }) => !readAt) && <MarkAllRead />}
      <ul className="mt-4 divide-y">
        {items.map((item) => (
          <li key={item.id}>
            <UpdateLink
              id={item.id}
              grievanceId={item.grievanceId}
              title={item.title}
              body={item.body}
              unread={item.readAt === null}
              date={formatDate(item.createdAt, language, true)}
            />
          </li>
        ))}
      </ul>
      {nextCursor && (
        <LinkButton
          href={{ pathname: "/updates", query: { cursor: nextCursor } }} variant="outline" className="mt-6"
        >
          {text.common.more}
        </LinkButton>
      )}
    </>
  );
}
