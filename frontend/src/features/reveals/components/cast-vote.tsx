"use client";

import { EyeIcon, ShieldCheckIcon, VoteIcon } from "lucide-react";
import { ActionDialog } from "@/components/forms/action-dialog";
import { NoteField } from "@/components/forms/note-field";
import { useText } from "@/lib/i18n/text-provider";
import { castVote } from "../actions";

export function CastVote({ voteId, reason, context }: {
  voteId: string; reason: string; context: string;
}) {
  const { reveal } = useText().text.staff;
  return (
    <ActionDialog
      label={reveal.review}
      icon={<VoteIcon aria-hidden="true" />}
      description={reveal.effect}
      submitLabel={reveal.submit}
      button={{ variant: "outline", size: "compact" }}
      onSubmit={(form) => castVote(voteId, form.get("decision") === "allow", String(form.get("note")))}
    >
      <div className="rounded-xl bg-muted p-3">
        <p className="text-xs text-muted-foreground">{context}</p>
        <p className="mt-2 text-sm font-semibold">{reveal.requestReason}</p>
        <p className="text-sm wrap-anywhere">{reason}</p>
      </div>
      <fieldset className="grid gap-2">
        <legend className="mb-2 text-sm font-medium">{reveal.votesText}</legend>
        {([
          ["allow", reveal.allow, EyeIcon],
          ["keep", reveal.keep, ShieldCheckIcon],
        ] as const).map(([value, label, Icon]) => (
          <label key={value} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border p-3 text-sm has-checked:border-primary has-checked:bg-brand-tint">
            <input required type="radio" name="decision" value={value} className="size-4 shrink-0 accent-primary" />
            <Icon className="size-4 shrink-0 text-primary" aria-hidden="true" />
            {label}
          </label>
        ))}
      </fieldset>
      <NoteField label={reveal.voteReason} />
    </ActionDialog>
  );
}
