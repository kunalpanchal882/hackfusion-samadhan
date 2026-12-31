"use client";

import type { CaseDetail } from "@hackfusion/shared";
import { FileIcon } from "lucide-react";
import Image from "next/image";
import { FormError } from "@/components/forms/form-error";
import { RemoveButton } from "@/components/forms/remove-button";
import { API_BASE } from "@/lib/api/client";
import { isShownAsPicture } from "@/lib/api/limits";
import { fill } from "@/lib/i18n/language";
import { useText } from "@/lib/i18n/text-provider";
import { useRemoveFile } from "../hooks/use-remove-file";

/** Shows in the chat that the files arrived. On a phone the details are on another tab. */
export function AttachedFiles({
  draft,
  onChange,
}: {
  draft: CaseDetail | null;
  onChange: (draft: CaseDetail) => void;
}) {
  const { text } = useText();
  const { remove, removing, error } = useRemoveFile(draft, onChange);
  const files = draft?.attachments ?? [];
  if (files.length === 0) return <FormError error={error} />;
  return (
    <div className="grid justify-items-end gap-3">
      <p className="text-sm text-muted-foreground">{text.report.filesAdded}</p>
      <ul className="flex flex-wrap justify-end gap-4">
        {files.map(({ id, mimeType }, index) => (
          <li key={id} className="relative">
            <a
              href={`${API_BASE}/attachments/${id}/content`}
              target="_blank"
              rel="noreferrer"
              aria-label={text.draft.openFile}
              className="relative flex size-20 items-center justify-center overflow-hidden rounded-xl bg-muted"
            >
              {isShownAsPicture(mimeType) ? (
                <Image
                  // The API checks the session on every request, so the image server cannot cache it.
                  unoptimized
                  fill
                  src={`${API_BASE}/attachments/${id}/content`}
                  alt=""
                  className="object-cover"
                />
              ) : (
                <FileIcon className="size-6" aria-hidden="true" />
              )}
            </a>
            {remove && (
              <RemoveButton
                label={fill(text.draft.removeFile, { number: String(index + 1) })}
                pending={removing === id}
                disabled={removing !== null}
                onRemove={() => remove(id)}
              />
            )}
          </li>
        ))}
      </ul>
      <FormError error={error} />
    </div>
  );
}
