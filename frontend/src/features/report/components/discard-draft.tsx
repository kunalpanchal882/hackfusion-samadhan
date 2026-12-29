"use client";

import { FormError } from "@/components/forms/form-error";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useAction } from "@/hooks/use-action";
import { useText } from "@/lib/i18n/text-provider";
import { cancelDraft } from "../actions";

export function DiscardDraft({
  id,
  onDiscarded,
}: {
  id: string;
  onDiscarded: () => void;
}) {
  const { text } = useText();
  const { run, pending, error } = useAction();
  const discard = () =>
    run(async () => {
      await cancelDraft(id);
      onDiscarded();
    });
  return (
    <AlertDialog>
      <AlertDialogTrigger render={<Button variant="ghost" />}>
        {text.draft.discard}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{text.draft.discardTitle}</AlertDialogTitle>
          <AlertDialogDescription>{text.draft.discardText}</AlertDialogDescription>
        </AlertDialogHeader>
        <FormError error={error} />
        <AlertDialogFooter>
          <AlertDialogCancel>{text.draft.keep}</AlertDialogCancel>
          <Button variant="destructive" onClick={discard} disabled={pending}>
            {text.draft.discard}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
