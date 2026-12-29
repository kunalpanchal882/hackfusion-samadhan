"use client";

import type { CaseDetail } from "@hackfusion/shared";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { updateDraft } from "../actions";
import type { FormLists } from "../queries";
import { DraftPanel } from "./draft-panel";

/** An unsent complaint opened from the list, without its chat. */
export function SavedDraft({
  saved,
  lists,
  signedIn,
}: {
  saved: CaseDetail;
  lists: FormLists;
  signedIn: boolean;
}) {
  const router = useRouter();
  const [draft, setDraft] = useState(saved);
  return (
    <DraftPanel
      draft={draft}
      lists={lists}
      signedIn={signedIn}
      onChange={setDraft}
      onSave={(fields) => updateDraft(draft.id, fields)}
      onDiscarded={() => {
        router.replace("/complaints");
        router.refresh();
      }}
    />
  );
}
