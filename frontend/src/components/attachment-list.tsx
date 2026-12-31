"use client";

import type { CaseAttachment } from "@hackfusion/shared";
import { FileIcon } from "lucide-react";
import Image from "next/image";
import { RemoveButton } from "@/components/forms/remove-button";
import { API_BASE } from "@/lib/api/client";
import { isShownAsPicture } from "@/lib/api/limits";
import { fill, formatDate } from "@/lib/i18n/language";
import { useText } from "@/lib/i18n/text-provider";

export function AttachmentList({
  attachments,
  forStaff = false,
  onRemove,
  removing = null,
}: {
  attachments: CaseAttachment[];
  forStaff?: boolean;
  /** Missing when the files can no longer be removed. */
  onRemove?: (id: string) => void;
  /** The file being removed now. */
  removing?: string | null;
}) {
  const { text, language } = useText();
  if (attachments.length === 0) return null;
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {attachments.map(({ id, mimeType, purpose, fromStaff, createdAt }, index) => {
        const fromCitizen = purpose === "COMPLAINT" || purpose === "EVIDENCE";
        const label = !fromCitizen
          ? text.cases.photoOf[purpose]
          : fromStaff
            ? text.cases.photoFromDepartment
            : forStaff
              ? text.staff.case.photo
              : text.cases.photoOf[purpose];
        return (
          <li key={id} className="relative">
            <a
              href={`${API_BASE}/attachments/${id}/content`}
              target="_blank"
              rel="noreferrer"
              className="relative flex aspect-square flex-col items-center justify-center gap-2 overflow-hidden rounded-2xl bg-muted text-sm"
            >
              {isShownAsPicture(mimeType) ? (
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
            {onRemove && (
              <RemoveButton
                label={fill(text.draft.removeFile, { number: String(index + 1) })}
                pending={removing === id}
                disabled={removing !== null}
                onRemove={() => onRemove(id)}
              />
            )}
            <p className="mt-1.5 text-xs text-muted-foreground">
              {label} · {formatDate(createdAt, language)}
            </p>
          </li>
        );
      })}
    </ul>
  );
}
