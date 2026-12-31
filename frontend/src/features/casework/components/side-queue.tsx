"use client";

import {
  CircleAlertIcon,
  CirclePlayIcon,
  HourglassIcon,
  LayersIcon,
  WrenchIcon,
} from "lucide-react";
import { usePathname } from "next/navigation";
import { SideHeading, SideLink } from "@/components/layout/side-link";
import { useText } from "@/lib/i18n/text-provider";
import { cn } from "@/lib/utils";
import { TASK_FILTERS, type TaskFilter } from "../task-filter";

const ICONS = {
  all: LayersIcon,
  overdue: CircleAlertIcon,
  ready: CirclePlayIcon,
  active: WrenchIcon,
  waiting: HourglassIcon,
};

/** The same filters as on the Today page, with their counts, on every page. */
export function SideQueue({ counts }: { counts: Record<TaskFilter, number> }) {
  const { nav, today: { filters } } = useText().text.staff;
  const pathname = usePathname();
  if (pathname === "/work") return null;
  return (
    <>
    <SideHeading>{nav.today}</SideHeading>
    <ul className="grid gap-0.5">
      {TASK_FILTERS.map((filter) => (
        <li key={filter}>
          <SideLink
            href={{ pathname: "/work", query: { show: filter } }}
            Icon={ICONS[filter]}
            active={false}
            end={
              <span
                className={cn(
                  "text-sm tabular-nums",
                  filter === "overdue" && counts.overdue > 0
                    ? "font-medium text-destructive"
                    : "text-muted-foreground",
                )}
              >
                {counts[filter]}
              </span>
            }
          >
            {filters[filter]}
          </SideLink>
        </li>
      ))}
    </ul>
    </>
  );
}
