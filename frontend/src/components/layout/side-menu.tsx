"use client";

import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { type ReactNode, useState } from "react";
import { useText } from "@/lib/i18n/text-provider";
import { cn } from "@/lib/utils";

/** The column on the left of wide screens. It can be folded away to give a page more room. */
export function SideMenu({
  top,
  footer,
  children,
}: {
  /** Beside the fold button. */
  top?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}) {
  const { text } = useText();
  const [open, setOpen] = useState(true);
  const Icon = open ? ChevronLeftIcon : ChevronRightIcon;
  return (
    <div className={cn("hidden shrink-0 flex-col gap-3 lg:flex", open && "w-60")}>
      <div className="flex items-center justify-between gap-2">
        {open && <div className="min-w-0 flex-1">{top}</div>}
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-label={open ? text.app.hideSide : text.app.showSide}
          className="flex size-11 shrink-0 items-center justify-center rounded-full bg-card shadow-soft transition-colors duration-200 hover:bg-brand-tint"
        >
          <Icon className="size-5" aria-hidden="true" />
        </button>
      </div>
      {/* Stays mounted, so its links keep their state. */}
      <div className={cn("relative min-h-0 flex-1 overflow-y-auto", !open && "hidden")}>{children}</div>
      <div className={cn(!open && "hidden")}>{footer}</div>
    </div>
  );
}
