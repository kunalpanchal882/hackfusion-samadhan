"use client";

import { MessageSquareTextIcon } from "lucide-react";
import type { CurrentConversation } from "@hackfusion/shared";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { PageTitle } from "@/components/layout/page-title";
import { useText } from "@/lib/i18n/text-provider";
import { cn } from "@/lib/utils";
import { uuid } from "@/lib/uuid";
import type { FormLists } from "../queries";
import { createReportSession } from "../report-session";
import { ChatPane } from "./chat-pane";
import { ContinueOnWhatsApp } from "./continue-on-whatsapp";
import { DraftPanel } from "./draft-panel";
import { type Pane, PaneSwitch } from "./pane-switch";

/** Chat and complaint side by side, or one at a time on a phone. Both work on the same draft. */
export function ReportWorkspace({
  chat,
  current,
  lists,
  signedIn,
  whatsapp,
  starter,
  review,
  manual,
}: {
  chat: string;
  current: CurrentConversation;
  lists: FormLists;
  signedIn: boolean;
  /** The citizen can go on there. */
  whatsapp: boolean;
  starter: string;
  review: boolean;
  manual: boolean;
}) {
  const { text, language } = useText();
  const router = useRouter();
  const [pane, setPane] = useState<Pane>(manual || review ? "draft" : "chat");
  const [draft, setDraft] = useState(current.draft);
  const [session] = useState(() => createReportSession(chat, current.conversation !== null, language));

  // The side menu is how a citizen comes back to an unsent complaint, so a new one appears there.
  const isNew = draft !== null && draft.id !== current.draft?.id;
  useEffect(() => {
    if (isNew) router.refresh();
  }, [isNew, router]);

  // Both panes stay mounted: hiding one must not lose a reply or a half-filled form.
  return (
    <div className="flex h-[calc(100dvh-9rem-env(safe-area-inset-bottom))] min-h-80 flex-col gap-3 px-3 pb-3 md:h-auto md:min-h-0 md:flex-1 md:p-0">
      <div className="max-md:hidden">
        <PageTitle Icon={MessageSquareTextIcon} title={text.report.title} note={text.home.languages} />
      </div>
      <PaneSwitch pane={pane} hasDraft={draft !== null} sent={Boolean(draft?.reference)} onChange={setPane} />
      <div className="flex min-h-0 flex-1 flex-col gap-3 xl:grid xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div
          className={cn(
            "flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl bg-sheet",
            pane !== "chat" && "max-xl:hidden",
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
          className={cn("min-h-0 flex-1 overflow-y-auto rounded-2xl bg-sheet", pane !== "draft" && "max-xl:hidden")}
        >
          <DraftPanel
            manual={manual}
            draft={draft}
            lists={lists}
            signedIn={signedIn}
            onChange={setDraft}
            onSave={(fields) => session.save(draft, fields)}
            onDiscarded={() => {
              // The deleted complaint must not colour the next one, so that gets its own chat.
              router.replace(`/report?chat=${uuid()}`);
              router.refresh();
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
