"use client";

import type { CaseDetail } from "@hackfusion/shared";
import { AttachmentList } from "@/components/attachment-list";
import { FileDrop } from "@/components/forms/file-drop";
import { useText } from "@/lib/i18n/text-provider";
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
  return (
    <div className="grid gap-3">
      <h3 className="font-semibold">{text.draft.photos}</h3>
      <AttachmentList attachments={draft.attachments} />
      <FileDrop
        label={text.draft.addPhoto}
        accept="image/jpeg,image/png,image/webp,image/heic,application/pdf,audio/*,video/mp4,video/webm"
        multiple
        pending={upload.pending}
        onFiles={(files) => void upload.upload(files)}
      />
      <UploadProblem upload={upload} />
    </div>
  );
}
