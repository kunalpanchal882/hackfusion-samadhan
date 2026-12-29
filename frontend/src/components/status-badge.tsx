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

/** Only the icon carries colour, and only when the status asks for attention or is good news. */
const TINT: Partial<Record<CaseStatus, string>> = {
  RESOLVED: "text-brand",
  REOPENED: "text-brand",
  CLOSED: "text-success",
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
    <span
      className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5 text-xs font-semibold"
    >
      <Icon className={cn("size-3.5", TINT[status])} aria-hidden="true" />
      {forStaff && status === "RESOLVED"
        ? text.staff.case.toConfirm
        : text.status[status]}
    </span>
  );
}
