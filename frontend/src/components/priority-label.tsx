import type { Priority } from "@hackfusion/shared";
import { SignalHighIcon, SignalIcon, SignalLowIcon, SignalMediumIcon } from "lucide-react";
import { getText } from "@/lib/i18n/server";
import { cn } from "@/lib/utils";

const ICONS = {
  LOW: SignalLowIcon,
  MEDIUM: SignalMediumIcon,
  HIGH: SignalHighIcon,
  CRITICAL: SignalIcon,
};

/** How urgent one piece of work is. More bars mean more urgent, so it never depends on colour. */
export async function PriorityLabel({ priority }: { priority: Priority }) {
  const { text } = await getText();
  const { case: words } = text.staff;
  const Icon = ICONS[priority];
  const urgent = priority === "HIGH" || priority === "CRITICAL";
  return (
    <span className={cn("inline-flex items-center gap-1.5", urgent && "font-semibold")}>
      <Icon className="size-4 text-brand" aria-hidden="true" />
      <span className="sr-only">{words.priority}:</span>
      {words.priorities[priority]}
    </span>
  );
}
