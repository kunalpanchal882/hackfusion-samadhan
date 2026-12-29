"use client";

import type { CaseDetail } from "@hackfusion/shared";
import { useState } from "react";
import { AttachmentList } from "@/components/attachment-list";
import { FileDrop } from "@/components/forms/file-drop";
import { FormError } from "@/components/forms/form-error";
import { useAction } from "@/hooks/use-action";
import { MAX_UPLOAD_BYTES } from "@/lib/api/limits";
import { useText } from "@/lib/i18n/text-provider";
import { loadCase, uploadFile } from "../actions";

export function DraftFiles({
  draft,
  onChange,
}: {
  draft: CaseDetail;
  onChange: (draft: CaseDetail) => void;
}) {
  const { text } = useText();
  const { run, pending, error } = useAction();
  const [tooLarge, setTooLarge] = useState(false);

  function upload(files: File[]) {
    setTooLarge(files.some(({ size }) => size > MAX_UPLOAD_BYTES));
    run(async () => {
      try {
        for (const file of files) {
          if (file.size <= MAX_UPLOAD_BYTES) await uploadFile(draft.id, file);
        }
      } finally {
        // Shows the files that arrived, also when a later one failed.
        onChange(await loadCase(draft.id));
      }
    });
  }

  return (
    <div className="grid gap-3">
      <h3 className="font-semibold">{text.draft.photos}</h3>
      <AttachmentList attachments={draft.attachments} />
      <FileDrop
        label={text.draft.addPhoto}
        accept="image/jpeg,image/png,image/webp,image/heic,application/pdf,audio/*,video/mp4,video/webm"
        multiple
        pending={pending}
        onFiles={upload}
      />
      {tooLarge && (
        <p role="alert" className="text-sm text-destructive">
          {text.draft.tooLarge}
        </p>
      )}
      <FormError error={error} />
    </div>
  );
}
