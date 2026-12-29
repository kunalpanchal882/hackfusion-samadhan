"use client";

import { FormError } from "@/components/forms/form-error";
import { useText } from "@/lib/i18n/text-provider";
import type { Upload } from "../hooks/use-upload";

export function UploadProblem({ upload }: { upload: Upload }) {
  const { text } = useText();
  return (
    <>
      {upload.tooLarge && (
        <p role="alert" className="text-sm text-destructive">
          {text.draft.tooLarge}
        </p>
      )}
      <FormError error={upload.error} />
    </>
  );
}
