"use client";

import type { CaseAttachment } from "@hackfusion/shared";
import { FileIcon } from "lucide-react";
import Image from "next/image";
import { API_BASE } from "@/lib/api/client";
import { isShownAsPicture } from "@/lib/api/limits";
import { useText } from "@/lib/i18n/text-provider";

/** Shows in the chat that the files arrived. On a phone the details are on another tab. */
export function AttachedFiles({ files }: { files: CaseAttachment[] }) {
  const { text } = useText();
  if (files.length === 0) return null;
  return (
    <div className="grid justify-items-end gap-2">
      <p className="text-sm text-muted-foreground">{text.report.filesAdded}</p>
      <ul className="flex flex-wrap justify-end gap-2">
        {files.map(({ id, mimeType }) => (
          <li key={id}>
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
          </li>
        ))}
      </ul>
    </div>
  );
}
