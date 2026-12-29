"use client";

import { useText } from "@/lib/i18n/text-provider";
import { cn } from "@/lib/utils";

export type Pane = "chat" | "draft";

/** Phones show one pane at a time. */
export function PaneSwitch({
  pane,
  hasDraft,
  onChange,
}: {
  pane: Pane;
  hasDraft: boolean;
  onChange: (pane: Pane) => void;
}) {
  const { text } = useText();
  const labels = { chat: text.report.chatTab, draft: text.report.detailsTab };
  return (
    <div className="mx-4 mt-3 grid shrink-0 grid-cols-2 rounded-xl bg-secondary p-1 md:hidden">
      {(["chat", "draft"] as const).map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={pane === option}
          onClick={() => onChange(option)}
          className={cn(
            "flex min-h-11 items-center justify-center gap-2 rounded-lg text-sm font-medium transition-colors duration-200",
            pane === option ? "bg-background shadow-raised" : "text-muted-foreground",
          )}
        >
          {labels[option]}
          {option === "draft" && hasDraft && (
            <span className="size-2 rounded-full bg-primary" aria-hidden="true" />
          )}
        </button>
      ))}
    </div>
  );
}
