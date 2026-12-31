"use client";

import type { CaseDetail } from "@hackfusion/shared";
import { FilePenLineIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { EmptyPanel } from "@/components/empty-panel";
import { FormError } from "@/components/forms/form-error";
import { LinkButton } from "@/components/link-button";
import { Button } from "@/components/ui/button";
import { useAction } from "@/hooks/use-action";
import { useText } from "@/lib/i18n/text-provider";
import { cancelDraft } from "../actions";
import { moveReport } from "../pending-report";

/** A guest can hold one complaint only, so a new one needs a decision about the unsent one. */
export function UnsentDraft({
  draft,
  chat,
  newChat,
}: {
  draft: Pick<CaseDetail, "id" | "description">;
  /** Where the unsent complaint was written. */
  chat: string;
  newChat: string;
}) {
  const { text } = useText();
  const router = useRouter();
  const { run, pending, error } = useAction();

  function goOn() {
    moveReport(chat);
    router.replace(`/report?chat=${chat}`);
  }

  const startNew = () =>
    run(async () => {
      await cancelDraft(draft.id);
      router.refresh();
    });

  return (
    <EmptyPanel illustration="complaints" Icon={FilePenLineIcon} title={text.unsent.title} text={text.unsent.hint}>
      {draft.description && (
        <blockquote className="line-clamp-3 max-w-sm rounded-2xl bg-card px-4 py-3 text-sm text-pretty shadow-soft">
          {draft.description}
        </blockquote>
      )}
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        <Button onClick={goOn} disabled={pending}>
          {text.unsent.goOn}
        </Button>
        <Button variant="outline" onClick={startNew} disabled={pending}>
          {text.unsent.startNew}
        </Button>
        <LinkButton
          variant="ghost"
          href={{ pathname: "/sign-in", query: { next: `/report?chat=${newChat}` } }}
        >
          {text.unsent.signIn}
        </LinkButton>
      </div>
      <FormError error={error} />
    </EmptyPanel>
  );
}
