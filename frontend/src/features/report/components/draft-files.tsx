"use client";

import type { CaseDetail } from "@hackfusion/shared";
import { ImagePlusIcon } from "lucide-react";
import { useState } from "react";
import { AttachmentList } from "@/components/attachment-list";
import { FormError } from "@/components/forms/form-error";
import { Spinner } from "@/components/ui/spinner";
import { useAction } from "@/hooks/use-action";
import { useText } from "@/lib/i18n/text-provider";
import { loadCase, uploadFile } from "../actions";

const MAX_BYTES = 15 * 1024 * 1024;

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
    setTooLarge(files.some(({ size }) => size > MAX_BYTES));
    run(async () => {
      try {
        for (const file of files) {
          if (file.size <= MAX_BYTES) await uploadFile(draft.id, file);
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
      <label className="flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-input text-sm font-medium transition-colors duration-200 hover:bg-muted has-disabled:cursor-wait has-focus-visible:ring-2 has-focus-visible:ring-ring">
        {pending ? <Spinner /> : <ImagePlusIcon className="size-5" aria-hidden="true" />}
        {pending ? text.draft.uploading : text.draft.addPhoto}
        <input
          type="file"
          multiple
          className="sr-only"
          accept="image/jpeg,image/png,image/webp,image/heic,application/pdf,audio/*,video/mp4,video/webm"
          disabled={pending}
          onChange={(event) => {
            upload(Array.from(event.target.files ?? []));
            event.target.value = "";
          }}
        />
      </label>
      {tooLarge && (
        <p role="alert" className="text-sm text-destructive">
          {text.draft.tooLarge}
        </p>
      )}
      <FormError error={error} />
    </div>
  );
}
