"use client";

import type { CurrentConversation } from "@hackfusion/shared";
import { useState } from "react";
import { useText } from "@/lib/i18n/text-provider";
import { cn } from "@/lib/utils";
import type { FormLists } from "../queries";
import { createReportSession } from "../report-session";
import { ChatPane } from "./chat-pane";
import { DraftPanel } from "./draft-panel";
import { type Pane, PaneSwitch } from "./pane-switch";

/** Chat and complaint side by side, or one at a time on a phone. Both work on the same draft. */
export function ReportWorkspace({
  current,
  lists,
  signedIn,
  starter,
}: {
  current: CurrentConversation;
  lists: FormLists;
  signedIn: boolean;
  starter: string;
}) {
  const { language } = useText();
  const [pane, setPane] = useState<Pane>("chat");
  const [draft, setDraft] = useState(current.draft);
  const [session] = useState(() =>
    createReportSession(current.conversation?.id ?? null, language),
  );

  // Both panes stay mounted: hiding one must not lose a reply or a half-filled form.
  return (
    <div className="mx-auto flex h-[calc(100dvh-9rem)] w-full max-w-7xl flex-col md:grid md:h-[calc(100dvh-5rem)] md:grid-cols-2 lg:grid-cols-5">
      <PaneSwitch pane={pane} hasDraft={draft !== null} onChange={setPane} />
      <div
        className={cn(
          "flex min-h-0 flex-1 flex-col lg:col-span-3",
          pane !== "chat" && "max-md:hidden",
        )}
      >
        <ChatPane
          session={session}
          draft={draft}
          saved={current.messages}
          starter={starter}
          onDraft={setDraft}
        />
      </div>
      <div
        className={cn(
          "min-h-0 flex-1 overflow-y-auto md:border-l lg:col-span-2",
          pane !== "draft" && "max-md:hidden",
        )}
      >
        <DraftPanel
          draft={draft}
          lists={lists}
          signedIn={signedIn}
          onChange={setDraft}
          onSave={(fields) => session.save(draft, fields)}
          onDiscarded={() => {
            session.reset();
            setDraft(null);
          }}
        />
      </div>
    </div>
  );
}
