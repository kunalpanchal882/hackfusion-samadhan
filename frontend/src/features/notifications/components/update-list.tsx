import type { InboxItem } from "@hackfusion/shared";
import { ArrowLeftIcon, ArrowRightIcon, BellIcon } from "lucide-react";
import type { Route } from "next";
import { EmptyPanel } from "@/components/empty-panel";
import { LinkButton } from "@/components/link-button";
import { Table, TableBody, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getText } from "@/lib/i18n/server";
import { groupUpdates } from "../group-updates";
import { listUpdates } from "../queries";
import { MarkAllRead } from "./mark-all-read";
import { UpdateGroup } from "./update-group";

/** About a draft that was not sent. Staff are told that it exists, but may not read it. */
const PRIVATE_TOPICS = new Set(["draft.very-urgent"]);

export async function UpdateList({
  path,
  audience = "citizen",
  casePath,
  fallback,
  cursor,
  places,
}: {
  /** This page, for the next page of the list. */
  path: "/updates" | "/work/updates";
  audience?: "citizen" | "staff" | "admin";
  /** Null for people who cannot open cases. */
  casePath: "/complaints" | "/work/cases" | null;
  /** Where an update without a readable case leads. */
  fallback: Route;
  cursor?: string;
  places?: ReadonlyMap<string, string | null>;
}) {
  const hrefOf = ({ grievanceId, topic }: InboxItem): Route => {
    if (audience === "admin" && topic === "whatsapp.unlinked") return "/account#whatsapp-setup";
    if (audience === "admin" && topic === "delivery.failed") return "/admin/activity?show=failedMessages";
    return casePath && grievanceId && !PRIVATE_TOPICS.has(topic) ? `${casePath}/${grievanceId}` : fallback;
  };

  const [{ text }, { items, nextCursor }] = await Promise.all([getText(), listUpdates(cursor)]);
  const updates = text.updates;
  return (
    <div className="mx-auto grid max-w-4xl gap-4">
      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2">
        <p className="text-sm text-muted-foreground sm:text-base">{updates[audience]}</p>
        {items.length > 0 && <MarkAllRead pageHasUnread={items.some(({ readAt }) => !readAt)} />}
      </div>
      {items.length === 0 ? (
        <EmptyPanel illustration="updates" Icon={BellIcon} title={updates.emptyTitle} />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border/70 bg-card shadow-soft">
          <Table role="table" aria-label={updates.title} className="max-md:block">
            <TableHeader role="rowgroup" className="bg-muted/80 max-md:sr-only">
              <TableRow role="row">
                <TableHead scope="col" role="columnheader" className="w-1/3 px-5">{updates.about}</TableHead>
                <TableHead scope="col" role="columnheader" className="px-5">{updates.newest}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody role="rowgroup" className="max-md:block">
              {groupUpdates(items).map((group) => (
                <UpdateGroup key={group.key} place={places?.get(group.key)} group={group} hrefOf={hrefOf} />
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      {(cursor || nextCursor) && (
        <div className="flex flex-wrap justify-between gap-2">
          {cursor && (
            <LinkButton href={path} variant="ghost" size="compact">
              <ArrowLeftIcon aria-hidden="true" />
              {updates.latest}
            </LinkButton>
          )}
          {nextCursor && (
            <LinkButton href={{ pathname: path, query: { cursor: nextCursor } }}
              variant="outline" size="compact" className="ml-auto">
              {updates.older}
              <ArrowRightIcon aria-hidden="true" />
            </LinkButton>
          )}
        </div>
      )}
    </div>
  );
}
