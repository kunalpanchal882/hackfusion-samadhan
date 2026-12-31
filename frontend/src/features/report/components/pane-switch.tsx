"use client";

import { FileTextIcon, MessagesSquareIcon } from "lucide-react";
import { useText } from "@/lib/i18n/text-provider";
import { cn } from "@/lib/utils";

export type Pane = "chat" | "draft";

/** Phones show one pane at a time. */
export function PaneSwitch({
  pane,
  hasDraft,
  sent,
  onChange,
}: {
  pane: Pane;
  hasDraft: boolean;
  sent: boolean;
  onChange: (pane: Pane) => void;
}) {
  const { text } = useText();
  const labels = { chat: text.report.chatTab, draft: sent ? text.report.detailsTab : hasDraft ? text.draft.reviewDraft : text.draft.fill };
  return (
    <div className="grid shrink-0 grid-cols-2 rounded-full bg-card/60 p-1 xl:hidden">
      {(["chat", "draft"] as const).map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={pane === option}
          onClick={() => onChange(option)}
          className={cn(
            "flex min-h-11 items-center justify-center gap-1.5 rounded-full px-2 text-sm font-medium transition-colors duration-200",
            pane === option ? "bg-card shadow-soft" : "text-muted-foreground",
          )}
        >
          {option === "chat" ? (
            <MessagesSquareIcon aria-hidden="true" className="size-4 shrink-0" />
          ) : (
            <FileTextIcon aria-hidden="true" className="size-4 shrink-0" />
          )}
          {labels[option]}
          {option === "draft" && hasDraft && !sent && pane === "chat" && (
            <span className="size-2 rounded-full bg-primary" aria-hidden="true" />
          )}
        </button>
      ))}
    </div>
  );
}
