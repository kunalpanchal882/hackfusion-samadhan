import { CheckIcon } from "lucide-react";
import type { ReactNode } from "react";
import { DataTable } from "@/components/data-table";
import { EmptyPanel } from "@/components/empty-panel";
import { FilterPills } from "@/components/filter-pills";
import { LinkButton } from "@/components/link-button";
import { getText } from "@/lib/i18n/server";
import {
  ACTIVITY_VIEWS,
  type ActivityView,
  listAgentRuns,
  listAudit,
  listFailedMessages,
} from "../queries";
import { AuditList } from "./audit-list";
import { FailedMessageList } from "./failed-message-list";
import { RunList } from "./run-list";

interface Loaded {
  rows: ReactNode;
  isEmpty: boolean;
  nextCursor: string | null;
}

async function load(view: ActivityView, cursor?: string): Promise<Loaded> {
  switch (view) {
    case "audit": {
      const { items, nextCursor } = await listAudit(cursor);
      return { rows: <AuditList items={items} />, isEmpty: !items.length, nextCursor };
    }
    case "aiRuns": {
      const { items, nextCursor } = await listAgentRuns(cursor);
      return { rows: <RunList items={items} />, isEmpty: !items.length, nextCursor };
    }
    case "failedMessages": {
      const { items, nextCursor } = await listFailedMessages(cursor);
      return { rows: <FailedMessageList items={items} />, isEmpty: !items.length, nextCursor };
    }
  }
}

/** Three logs behind one row of pills. */
export async function Activity({ view, cursor }: { view: ActivityView; cursor?: string }) {
  const [{ text }, { rows, isEmpty, nextCursor }] = await Promise.all([
    getText(),
    load(view, cursor),
  ]);
  const { admin, today } = text.staff;
  return (
    <div className="grid grid-cols-1 gap-6">
      <FilterPills
        label={admin.activityTitle}
        pills={ACTIVITY_VIEWS.map((value) => ({
          href: { pathname: "/admin/activity", query: { show: value } },
          label: admin[value],
          active: value === view,
        }))}
      />
      {isEmpty ? (
        <EmptyPanel illustration="work" Icon={CheckIcon} title={today.none} />
      ) : (
        <DataTable label={admin[view]} columns={[
          { label: admin.what, className: "w-2/3 sm:w-3/4" },
          { label: admin.when },
        ]}>{rows}</DataTable>
      )}
      {nextCursor && (
        <LinkButton
          href={{ pathname: "/admin/activity", query: { show: view, cursor: nextCursor } }}
          variant="outline"
          className="justify-self-start"
        >
          {text.common.more}
        </LinkButton>
      )}
    </div>
  );
}
