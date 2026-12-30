import type { InboxItem } from "@hackfusion/shared";
import { BellIcon } from "lucide-react";
import type { Route } from "next";
import { EmptyPanel } from "@/components/empty-panel";
import { LinkButton } from "@/components/link-button";
import { getText } from "@/lib/i18n/server";
import { groupUpdates } from "../group-updates";
import { listUpdates } from "../queries";
import { MarkAllRead } from "./mark-all-read";
import { UpdateGroup } from "./update-group";

/** About a draft that was not sent. Staff are told that it exists, but may not read it. */
const PRIVATE_TOPICS = new Set(["draft.very-urgent"]);

export async function UpdateList({
  path,
  casePath,
  fallback,
  cursor,
}: {
  /** This page, for the next page of the list. */
  path: "/updates" | "/work/updates";
  /** Null for people who cannot open cases. */
  casePath: "/complaints" | "/work/cases" | null;
  /** Where an update without a readable case leads. */
  fallback: Route;
  cursor?: string;
}) {
  const hrefOf = ({ grievanceId, topic }: InboxItem): Route =>
    casePath && grievanceId && !PRIVATE_TOPICS.has(topic)
      ? `${casePath}/${grievanceId}`
      : fallback;

  const [{ text }, { items, nextCursor }] = await Promise.all([
    getText(),
    listUpdates(cursor),
  ]);
  if (items.length === 0) {
    return (
      <EmptyPanel Icon={BellIcon} title={text.updates.emptyTitle} text={text.updates.empty} />
    );
  }
  return (
    <>
      {items.some(({ readAt }) => !readAt) && <MarkAllRead />}
      <ul className="mt-2 grid items-start gap-4 lg:grid-cols-2">
        {groupUpdates(items).map((group) => (
          <li key={group.key}>
            <UpdateGroup group={group} hrefOf={hrefOf} />
          </li>
        ))}
      </ul>
      {nextCursor && (
        <LinkButton
          href={{ pathname: path, query: { cursor: nextCursor } }} variant="outline" className="mt-6"
        >
          {text.common.more}
        </LinkButton>
      )}
    </>
  );
}
