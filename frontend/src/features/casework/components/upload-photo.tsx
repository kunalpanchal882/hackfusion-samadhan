"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { FileDrop } from "@/components/forms/file-drop";
import { FormError } from "@/components/forms/form-error";
import { useAction } from "@/hooks/use-action";
import { MAX_UPLOAD_BYTES } from "@/lib/api/limits";
import { useText } from "@/lib/i18n/text-provider";
import { uploadRepairPhoto } from "../actions";

export function UploadPhoto({
  caseId,
  purpose,
  label,
}: {
  caseId: string;
  purpose: "BEFORE_RESOLUTION" | "AFTER_RESOLUTION";
  label: string;
}) {
  const { text } = useText();
  const router = useRouter();
  const { run, pending, error } = useAction();
  const [tooLarge, setTooLarge] = useState(false);
  return (
    <div className="grid content-start gap-2">
      <FileDrop
        label={label}
        accept="image/jpeg,image/png,image/webp,image/heic"
        pending={pending}
        onFiles={([file]) => {
          if (!file) return;
          setTooLarge(file.size > MAX_UPLOAD_BYTES);
          if (file.size > MAX_UPLOAD_BYTES) return;
          run(async () => {
            await uploadRepairPhoto(caseId, purpose, file);
            router.refresh();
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
