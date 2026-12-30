"use client";

import type { CurrentConversation } from "@hackfusion/shared";
import { useState } from "react";
import { PageTitle } from "@/components/layout/page-title";
import { useText } from "@/lib/i18n/text-provider";
import { cn } from "@/lib/utils";
import type { FormLists } from "../queries";
import { createReportSession } from "../report-session";
import { ChatPane } from "./chat-pane";
import { ContinueOnWhatsApp } from "./continue-on-whatsapp";
import { DraftPanel } from "./draft-panel";
import { type Pane, PaneSwitch } from "./pane-switch";

/** Chat and complaint side by side, or one at a time on a phone. Both work on the same draft. */
export function ReportWorkspace({
  current,
  lists,
  signedIn,
  whatsapp,
  starter,
}: {
  current: CurrentConversation;
  lists: FormLists;
  signedIn: boolean;
  /** The citizen can go on there. */
  whatsapp: boolean;
  starter: string;
}) {
  const { text, language } = useText();
  const [pane, setPane] = useState<Pane>("chat");
  const [draft, setDraft] = useState(current.draft);
  const [session] = useState(() =>
    createReportSession(current.conversation?.id ?? null, language),
  );

  // Both panes stay mounted: hiding one must not lose a reply or a half-filled form.
  return (
    <div className="flex h-[calc(100dvh-9.5rem)] flex-col gap-3 px-3 pb-3 md:h-auto md:min-h-0 md:flex-1 md:p-0">
      <div className="max-md:hidden">
        <PageTitle title={text.home.assistant} note={text.home.languages} />
      </div>
      <PaneSwitch pane={pane} hasDraft={draft !== null} onChange={setPane} />
      <div className="flex min-h-0 flex-1 flex-col gap-3 md:grid md:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_24rem]">
      <div
        className={cn(
          "flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl bg-glow",
          pane !== "chat" && "max-md:hidden",
        )}
      >
        <ChatPane
          session={session}
          draft={draft}
          saved={current.messages}
          starter={starter}
          signedIn={signedIn}
          onDraft={setDraft}
        />
      </div>
      <div
        className={cn(
          "min-h-0 flex-1 overflow-y-auto rounded-2xl bg-sheet",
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
        {whatsapp && draft && !draft.identityProtected && (
          <ContinueOnWhatsApp conversationId={session.conversationId} />
        )}
      </div>
      </div>
    </div>
  );
}
