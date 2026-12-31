"use client";

import type { CaseStatus } from "@hackfusion/shared";
import {
  CheckIcon,
  CircleDashedIcon,
  CircleHelpIcon,
  ClockIcon,
  RotateCcwIcon,
  SearchIcon,
  WrenchIcon,
  XIcon,
} from "lucide-react";
import { useText } from "@/lib/i18n/text-provider";
import { cn } from "@/lib/utils";

export const STATUS_ICONS: Record<CaseStatus, typeof CheckIcon> = {
  DRAFT: CircleDashedIcon,
  SUBMITTED: ClockIcon,
  HUMAN_REVIEW: SearchIcon,
  ASSIGNED: ClockIcon,
  IN_PROGRESS: WrenchIcon,
  RESOLVED: CircleHelpIcon,
  REOPENED: RotateCcwIcon,
  CLOSED: CheckIcon,
  CANCELLED: XIcon,
};

/** Reserve green for confirmed closure. A proposed fix still needs an answer. */
const TINT: Partial<Record<CaseStatus, string>> = {
  RESOLVED: "bg-brand-tint text-link",
  REOPENED: "bg-warning-tint text-warning",
  CLOSED: "bg-success-tint text-success",
};

export function StatusBadge({
  status,
  forStaff = false,
}: {
  status: CaseStatus;
  /** The citizen is asked to confirm a fix. Staff only wait for it. */
  forStaff?: boolean;
}) {
  const { text } = useText();
  const Icon = STATUS_ICONS[status];
  return (
    <span className={cn(
      "inline-flex w-fit max-w-full items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold",
      TINT[status] ?? "bg-secondary",
    )}>
      <Icon className="size-3.5 shrink-0" aria-hidden="true" />
      {forStaff && status === "RESOLVED" ? text.staff.case.toConfirm : text.status[status]}
    </span>
  );
}
