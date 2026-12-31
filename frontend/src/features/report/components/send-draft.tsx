"use client";

import type { CaseDetail } from "@hackfusion/shared";
import { useRouter, useSearchParams } from "next/navigation";
import { SendIcon } from "lucide-react";
import { FormError } from "@/components/forms/form-error";
import { LinkButton } from "@/components/link-button";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useAction } from "@/hooks/use-action";
import { useText } from "@/lib/i18n/text-provider";
import { reviewAddress } from "../report-address";
import { submitDraft } from "../actions";
import { DiscardDraft } from "./discard-draft";
import { SendUrgent } from "./send-urgent";

export function SendDraft({
  draft,
  signedIn,
  onSent,
  onDiscarded,
}: {
  draft: CaseDetail;
  signedIn: boolean;
  /** A guest stays here after sending. */
  onSent: (sent: CaseDetail) => void;
  onDiscarded: () => void;
}) {
  const { text } = useText();
  const router = useRouter();
  const chat = useSearchParams().get("chat");
  const { run, pending, error } = useAction();

  const send = () =>
    run(async () => {
      await submitDraft(draft.id, draft.draftVersion);
      router.push(`/complaints/${draft.id}?sent=1`);
      router.refresh();
    });

  return (
    <div className="grid gap-3 border-t pt-6">
      {draft.readyToSubmit && draft.openQuestions.length > 0 && (
        <p className="text-sm">{text.draft.urgent}</p>
      )}
      <FormError error={error} />
      {signedIn ? (
        <Button size="lg" onClick={send} disabled={!draft.readyToSubmit || pending}>
          {pending ? <Spinner /> : <SendIcon aria-hidden="true" />}
          {text.draft.submit}
        </Button>
      ) : draft.veryUrgent ? (
        <SendUrgent draft={draft} onSent={onSent} />
      ) : (
        <>
          <LinkButton
            href={{ pathname: "/sign-in", query: { next: chat ? reviewAddress(chat) : "/report" } }}
            size="lg"
          >
            {text.draft.signInToSubmit}
          </LinkButton>
          <p className="text-sm text-muted-foreground">{text.draft.signInHint}</p>
        </>
      )}
      <DiscardDraft id={draft.id} onDiscarded={onDiscarded} />
    </div>
  );
}
