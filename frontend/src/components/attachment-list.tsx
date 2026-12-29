"use client";

import type { CaseAttachment } from "@hackfusion/shared";
import { FileIcon } from "lucide-react";
import Image from "next/image";
import { API_BASE } from "@/lib/api/client";
import { useText } from "@/lib/i18n/text-provider";

/** Browsers other than Safari cannot show HEIC, so those open as files. */
const isShown = (mimeType: string) =>
  mimeType.startsWith("image/") && mimeType !== "image/heic";

export function AttachmentList({
  attachments,
  forStaff = false,
}: {
  attachments: CaseAttachment[];
  forStaff?: boolean;
}) {
  const { text } = useText();
  if (attachments.length === 0) return null;
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {attachments.map(({ id, mimeType, purpose }) => {
        const fromCitizen = purpose === "COMPLAINT" || purpose === "EVIDENCE";
        const label =
          forStaff && fromCitizen ? text.staff.case.photo : text.cases.photoOf[purpose];
        return (
          <li key={id}>
            <a
              href={`${API_BASE}/attachments/${id}/content`}
              target="_blank"
              rel="noreferrer"
              className="relative flex aspect-square flex-col items-center justify-center gap-2 overflow-hidden rounded-2xl bg-muted text-sm"
            >
              {isShown(mimeType) ? (
                <Image
                  // The API checks the session on every request, so the image server cannot cache it.
                  unoptimized
                  fill
                  src={`${API_BASE}/attachments/${id}/content`}
                  alt={label}
                  className="object-cover"
                />
              ) : (
                <>
                  <FileIcon className="size-6" aria-hidden="true" />
                  {text.draft.openFile}
                </>
              )}
            </a>
            <p className="mt-1.5 text-xs text-muted-foreground">{label}</p>
          </li>
        );
      })}
    </ul>
  );
}
