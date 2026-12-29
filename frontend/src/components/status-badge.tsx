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

const ICONS: Record<CaseStatus, typeof CheckIcon> = {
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

/** Only the icon carries colour, and only when the status asks for attention or is good news. */
const TINT: Partial<Record<CaseStatus, string>> = {
  RESOLVED: "text-brand",
  REOPENED: "text-brand",
  CLOSED: "text-success",
};

export function StatusBadge({
  status,
  floating = false,
  forStaff = false,
}: {
  status: CaseStatus;
  /** Lies on a photo. */
  floating?: boolean;
  /** The citizen is asked to confirm a fix. Staff only wait for it. */
  forStaff?: boolean;
}) {
  const { text } = useText();
  const Icon = ICONS[status];
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold",
        floating ? "bg-background shadow-raised" : "bg-secondary",
      )}
    >
      <Icon className={cn("size-3.5", TINT[status])} aria-hidden="true" />
      {forStaff && status === "RESOLVED"
        ? text.staff.case.toConfirm
        : text.status[status]}
    </span>
  );
}
