"use client";

import type { CaseDetail } from "@hackfusion/shared";
import { AttachmentList } from "@/components/attachment-list";
import { FileDrop } from "@/components/forms/file-drop";
import { FormError } from "@/components/forms/form-error";
import { COMPLAINT_FILE_TYPES } from "@/lib/api/limits";
import { useText } from "@/lib/i18n/text-provider";
import { useRemoveFile } from "../hooks/use-remove-file";
import { useUpload } from "../hooks/use-upload";
import { UploadProblem } from "./upload-problem";

export function DraftFiles({
  draft,
  onChange,
}: {
  draft: CaseDetail;
  onChange: (draft: CaseDetail) => void;
}) {
  const { text } = useText();
  const upload = useUpload({ getDraft: async () => draft, onChange });
  const removal = useRemoveFile(draft, onChange);
  return (
    <div className="grid gap-3">
      <h3 className="font-semibold">{text.draft.photos}</h3>
      <AttachmentList
        attachments={draft.attachments}
        onRemove={removal.remove}
        removing={removal.removing}
      />
      <FormError error={removal.error} />
      <FileDrop
        label={text.draft.addPhoto}
        accept={COMPLAINT_FILE_TYPES}
        multiple
        pending={upload.pending}
        onFiles={(files) => void upload.upload(files)}
      />
      <UploadProblem upload={upload} />
    </div>
  );
}
