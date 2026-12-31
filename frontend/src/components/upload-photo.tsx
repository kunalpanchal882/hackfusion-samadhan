"use client";

import type { CaseAttachment } from "@hackfusion/shared";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FileDrop } from "@/components/forms/file-drop";
import { FormError } from "@/components/forms/form-error";
import { useAction } from "@/hooks/use-action";
import { MAX_UPLOAD_BYTES, PHOTO_TYPES } from "@/lib/api/limits";
import { uploadFile } from "@/lib/api/upload-file";
import { useText } from "@/lib/i18n/text-provider";

/** Adds photos to a sent complaint at once. */
export function UploadPhoto({
  caseId,
  purpose,
  label,
  accept = PHOTO_TYPES,
  multiple,
}: {
  caseId: string;
  purpose: CaseAttachment["purpose"];
  label: string;
  accept?: string;
  multiple?: boolean;
}) {
  const { text } = useText();
  const router = useRouter();
  const { run, pending, error } = useAction();
  const [tooLarge, setTooLarge] = useState(false);
  return (
    <div className="grid content-start gap-2">
      <FileDrop
        label={label}
        accept={accept}
        multiple={multiple}
        pending={pending}
        onFiles={(files) => {
          const fitting = files.filter(({ size }) => size <= MAX_UPLOAD_BYTES);
          setTooLarge(fitting.length < files.length);
          if (fitting.length === 0) return;
          run(async () => {
            try {
              for (const file of fitting) await uploadFile(caseId, purpose, file);
            } finally {
              // Shows the photos that arrived, also when a later one failed.
              router.refresh();
            }
          });
        }}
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
