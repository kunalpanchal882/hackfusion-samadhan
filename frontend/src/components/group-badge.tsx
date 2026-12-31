import type { CaseGroup } from "@hackfusion/shared";
import { UsersIcon } from "lucide-react";
import { fill } from "@/lib/i18n/language";
import { getText } from "@/lib/i18n/server";

/** How often this problem was reported. Nothing for a single report. */
export async function GroupBadge({ group }: { group: CaseGroup | null }) {
  if (!group) return null;
  const { text } = await getText();
  return (
    <span className="inline-flex w-fit max-w-full items-center gap-1.5 rounded-full bg-brand-tint px-2.5 py-1 text-xs font-semibold text-link">
      <UsersIcon className="size-3.5 shrink-0" aria-hidden="true" />
      {fill(text.staff.group.badge, { count: String(group.reports) })}
    </span>
  );
}
